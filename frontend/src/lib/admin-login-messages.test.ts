import { describe, expect, it } from "vitest";
import { loginFailureMessage } from "./admin-http";

describe("loginFailureMessage", () => {
  it("keeps wrong-credential failures generic", () => {
    const message = loginFailureMessage(401);

    expect(message).toContain("Sign-in failed");
    expect(message).not.toMatch(/wrong|incorrect|invalid|password is|email is/i);
  });

  it("explains rate limiting", () => {
    expect(loginFailureMessage(429)).toContain("Too many attempts");
  });

  it("tells the user to reload when the browser session is out of date", () => {
    expect(loginFailureMessage(403)).toContain("Reload the page");
  });

  it("points at the backend for server errors and names the status", () => {
    const message = loginFailureMessage(502);

    expect(message).toContain("502");
    expect(message).toContain("backend");
  });

  it("explains an unreachable server when there is no status at all", () => {
    expect(loginFailureMessage(null)).toContain("could not be reached");
  });

  it("names the status for anything else", () => {
    expect(loginFailureMessage(400)).toContain("400");
  });
});
