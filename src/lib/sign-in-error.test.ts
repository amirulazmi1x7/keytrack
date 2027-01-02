import { describe, expect, it } from "vitest";
import { signInErrorMessage } from "./sign-in-error";

describe("signInErrorMessage", () => {
  it("says the email or password is wrong, without saying which", () => {
    expect(signInErrorMessage("invalid_credentials")).toBe(
      "That email and password don't match. Check them and try again.",
    );
  });

  it("asks the person to wait after too many tries", () => {
    expect(signInErrorMessage("over_request_rate_limit")).toMatch(/wait/i);
  });

  it("does not blame the password when something else went wrong", () => {
    for (const code of [undefined, "unexpected_failure"]) {
      expect(signInErrorMessage(code)).not.toMatch(/password/i);
    }
  });
});
