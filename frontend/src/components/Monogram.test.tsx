import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Monogram } from "./Monogram";

describe("Monogram", () => {
  it("shows the initials when there is no photo", () => {
    const html = renderToStaticMarkup(<Monogram name="Melek Sarısoy" />);

    expect(html).toContain("MS");
    expect(html).not.toContain("<img");
  });

  it("shows the photo when it is an uploaded image of this site", () => {
    const html = renderToStaticMarkup(<Monogram name="Melek Sarısoy" imageUrl="/api/public/media/abc-123.png" />);

    expect(html).toContain("<img");
    expect(html).toContain('src="/api/public/media/abc-123.png"');
    expect(html).not.toContain("MS");
  });

  it("falls back to the initials for any other address", () => {
    for (const bad of ["https://evil.example/me.png", "javascript:alert(1)", "//evil.example/a.png", "/other/a.png", ""]) {
      const html = renderToStaticMarkup(<Monogram name="Melek Sarısoy" imageUrl={bad} />);

      expect(html, bad).not.toContain("<img");
      expect(html, bad).toContain("MS");
    }
  });
});
