import { afterEach, describe, expect, it, vi } from "vitest";
import {
  decodeLoginState,
  encodeLoginState,
  exchangeLineCode,
  lineAuthorizeUrl,
  lineCallbackError,
  newLoginState,
  parseLineClaims,
  verifyLineIdToken,
} from "./line-login";

describe("login state", () => {
  it("round-trips through the cookie value", () => {
    const s = newLoginState();
    expect(s.state).not.toBe(s.nonce);
    expect(decodeLoginState(encodeLoginState(s))).toEqual(s);
  });

  it("keeps the account-page link mode", () => {
    const s = newLoginState(true);
    expect(s.link).toBe(true);
    expect(decodeLoginState(encodeLoginState(s))).toEqual(s);
    expect(decodeLoginState(encodeLoginState(newLoginState()))?.link).toBeUndefined();
  });

  it("rejects a missing or malformed cookie", () => {
    expect(decodeLoginState(undefined)).toBeNull();
    expect(decodeLoginState("")).toBeNull();
    expect(decodeLoginState("onlystate")).toBeNull();
    expect(decodeLoginState("a.b.c")).toBeNull();
    expect(decodeLoginState("a.b.link.d")).toBeNull();
  });
});

describe("lineAuthorizeUrl", () => {
  it("asks for openid, profile and email with our state and nonce", () => {
    const url = new URL(lineAuthorizeUrl("123", "https://x.tw/auth/line/callback", { state: "s1", nonce: "n1" }));
    expect(url.origin + url.pathname).toBe("https://access.line.me/oauth2/v2.1/authorize");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      response_type: "code",
      client_id: "123",
      redirect_uri: "https://x.tw/auth/line/callback",
      state: "s1",
      nonce: "n1",
      scope: "openid profile email",
      bot_prompt: "normal",
    });
  });
});

describe("lineCallbackError", () => {
  it("tells a cancelled sign-in from other errors", () => {
    expect(lineCallbackError("access_denied")).toBe("oauth_cancelled");
    expect(lineCallbackError("server_error")).toBe("oauth_failed");
  });
});

describe("parseLineClaims", () => {
  it("reads sub, email, name and picture", () => {
    expect(parseLineClaims({ sub: "U1", email: "a@b.tw", name: " Amy ", picture: "https://p" })).toEqual({
      sub: "U1",
      email: "a@b.tw",
      name: "Amy",
      picture: "https://p",
    });
  });

  it("allows a missing email but not a missing sub", () => {
    expect(parseLineClaims({ sub: "U1" })).toEqual({ sub: "U1", email: null, name: "", picture: null });
    expect(parseLineClaims({ email: "a@b.tw" })).toBeNull();
    expect(parseLineClaims(null)).toBeNull();
  });
});

describe("LINE API calls", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function stubFetch(status: number, body: unknown) {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("LINE_LOGIN_CHANNEL_ID", "123");
    vi.stubEnv("LINE_LOGIN_CHANNEL_SECRET", "secret");
    return fetchMock;
  }

  function sentForm(fetchMock: ReturnType<typeof stubFetch>) {
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    return { url, form: Object.fromEntries(init.body as URLSearchParams) };
  }

  it("exchanges the code with our channel credentials", async () => {
    const fetchMock = stubFetch(200, { id_token: "tok" });
    await expect(exchangeLineCode("c1", "https://x.tw/cb")).resolves.toBe("tok");
    expect(sentForm(fetchMock)).toEqual({
      url: "https://api.line.me/oauth2/v2.1/token",
      form: {
        grant_type: "authorization_code",
        code: "c1",
        redirect_uri: "https://x.tw/cb",
        client_id: "123",
        client_secret: "secret",
      },
    });
  });

  it("verifies the ID token with our channel id and nonce", async () => {
    const fetchMock = stubFetch(200, { sub: "U1", email: "a@b.tw" });
    await expect(verifyLineIdToken("tok", "n1")).resolves.toMatchObject({ sub: "U1", email: "a@b.tw" });
    expect(sentForm(fetchMock)).toEqual({
      url: "https://api.line.me/oauth2/v2.1/verify",
      form: { id_token: "tok", client_id: "123", nonce: "n1" },
    });
  });

  it("throws when LINE rejects the token", async () => {
    stubFetch(400, { error: "invalid_request", error_description: "Invalid IdToken Nonce." });
    await expect(verifyLineIdToken("tok", "bad")).rejects.toThrow(/400/);
  });
});
