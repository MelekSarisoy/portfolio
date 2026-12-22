import { describe, expect, it } from "vitest";
import { isActiveNav } from "./admin-nav";

describe("isActiveNav", () => {
  it("highlights the dashboard only on its own page", () => {
    expect(isActiveNav("/admin", "/admin")).toBe(true);
    expect(isActiveNav("/admin/posts", "/admin")).toBe(false);
  });

  it("highlights a section on its pages and on the pages below it", () => {
    expect(isActiveNav("/admin/posts", "/admin/posts")).toBe(true);
    expect(isActiveNav("/admin/posts/new", "/admin/posts")).toBe(true);
    expect(isActiveNav("/admin/posts/12", "/admin/posts")).toBe(true);
  });

  it("does not confuse sections whose names merely start the same", () => {
    expect(isActiveNav("/admin/postscript", "/admin/posts")).toBe(false);
    expect(isActiveNav("/admin/messages", "/admin/posts")).toBe(false);
  });
});
