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

  it("ignores case, spaces and unknown names", () => {
    expect(enabledOAuthProviders(" GOOGLE ,facebook")).toEqual(["google"]);
  });

  it("keeps LINE off for now, even when listed", () => {
    expect(enabledOAuthProviders("google,line")).toEqual(["google"]);
    expect(enabledOAuthProviders("line")).toEqual([]);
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
  it("reads the LINE sign-in identity only", () => {
    expect(lineUserIdOf(undefined)).toBeNull();
    expect(lineUserIdOf([{ provider: "google", id: "g1" }])).toBeNull();
    expect(lineUserIdOf([{ provider: "custom:line", id: "x", identity_data: { sub: "U123" } }])).toBe("U123");
    expect(lineUserIdOf([{ provider: "custom:line", id: "U456" }])).toBe("U456");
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

  it("LINE-only users have none until they set one", () => {
    const user = { identities: [{ provider: "custom:line" }], app_metadata: {} };
    expect(hasPassword(user)).toBe(false);
    expect(loginMethods(user)).toEqual(["line"]);
    expect(hasPassword({ ...user, app_metadata: { password_set: true } })).toBe(true);
  });
});
