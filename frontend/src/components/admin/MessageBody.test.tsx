import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MessageBody } from "./MessageBody";

describe("MessageBody", () => {
  it("escapes markup instead of rendering it", () => {
    const html = renderToStaticMarkup(
      <MessageBody text={'<script>alert(1)</script><img src=x onerror=alert(2)> & "tırnak"'} />,
    );

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&lt;img src=x onerror=alert(2)&gt;");
    expect(html).toContain("&amp;");
  });

  it("keeps line breaks visible through CSS instead of markup", () => {
    const html = renderToStaticMarkup(<MessageBody text={"birinci satır\nikinci satır"} />);

    expect(html).toContain("whitespace-pre-wrap");
    expect(html).toContain("birinci satır\nikinci satır");
    expect(html).not.toContain("<br");
  });
});
