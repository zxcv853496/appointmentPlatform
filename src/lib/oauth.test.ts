import { describe, expect, it } from "vitest";
import {
  enabledOAuthProviders,
  hasPassword,
  isOAuthKey,
  lineUserIdOf,
  loginMethods,
  oauthErrorCode,
  profileName,
} from "./oauth";

describe("enabledOAuthProviders", () => {
  it("is empty when unset", () => {
    expect(enabledOAuthProviders(undefined)).toEqual([]);
    expect(enabledOAuthProviders("")).toEqual([]);
  });

  it("keeps a fixed order and ignores case, spaces and unknown names", () => {
    expect(enabledOAuthProviders(" LINE , google,facebook")).toEqual(["google", "line"]);
  });
});

describe("isOAuthKey", () => {
  it("accepts only known providers", () => {
    expect(isOAuthKey("google")).toBe(true);
    expect(isOAuthKey("line")).toBe(true);
    expect(isOAuthKey("toString")).toBe(false);
    expect(isOAuthKey("github")).toBe(false);
  });
});

describe("oauthErrorCode", () => {
  it("tells a cancelled sign-in from a missing email", () => {
    expect(oauthErrorCode("access_denied", "The user denied")).toBe("oauth_cancelled");
    expect(oauthErrorCode("server_error", "Error getting user email from external provider")).toBe(
      "oauth_no_email",
    );
    expect(oauthErrorCode("server_error", "Unable to exchange external code")).toBe("oauth_failed");
    expect(oauthErrorCode("server_error", null)).toBe("oauth_failed");
  });
});

describe("lineUserIdOf", () => {
  it("reads the LINE user id the app stores in app_metadata", () => {
    expect(lineUserIdOf(undefined)).toBeNull();
    expect(lineUserIdOf({ identities: [{ provider: "google" }] })).toBeNull();
    expect(lineUserIdOf({ app_metadata: { line_user_id: "" } })).toBeNull();
    expect(lineUserIdOf({ app_metadata: { line_user_id: "U123" } })).toBe("U123");
  });
});

describe("profileName", () => {
  it("takes the first non-empty name, trimmed to 50 characters", () => {
    expect(profileName(undefined)).toBe("");
    expect(profileName({ full_name: "  ", name: " Amy " })).toBe("Amy");
    expect(profileName({ full_name: "a".repeat(60) })).toHaveLength(50);
  });
});

describe("hasPassword / loginMethods", () => {
  it("email sign-ups have a password", () => {
    const user = { identities: [{ provider: "email" }, { provider: "google" }] };
    expect(hasPassword(user)).toBe(true);
    expect(loginMethods(user)).toEqual(["password", "google"]);
  });

  it("LINE sign-ups have none until they set one, despite their email identity", () => {
    const user = { identities: [{ provider: "email" }], app_metadata: { line_user_id: "U1", password_set: false } };
    expect(hasPassword(user)).toBe(false);
    expect(loginMethods(user)).toEqual(["line"]);
    const withPassword = { ...user, app_metadata: { ...user.app_metadata, password_set: true } };
    expect(hasPassword(withPassword)).toBe(true);
    expect(loginMethods(withPassword)).toEqual(["password", "line"]);
  });

  it("Google-only users have none until they set one", () => {
    const user = { identities: [{ provider: "google" }], app_metadata: {} };
    expect(hasPassword(user)).toBe(false);
    expect(loginMethods(user)).toEqual(["google"]);
  });

  it("an email user who later signs in with LINE keeps the password", () => {
    const user = { identities: [{ provider: "email" }], app_metadata: { line_user_id: "U1" } };
    expect(loginMethods(user)).toEqual(["password", "line"]);
  });
});
