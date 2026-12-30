import { describe, expect, it } from "vitest";
import { cleanCoverUrl, cleanMediumLink, decodeEntities, mediumFeedUrl, parseMediumFeed, stripHtml } from "./medium";

const item = (
  options: { title?: string; link?: string; date?: string; categories?: string[]; description?: string; content?: string } = {},
) => {
  const {
    title = "Başlık",
    link = "https://medium.com/@melek_sarisoy/yazi-abc123?source=rss-1------2",
    date = "Fri, 07 Nov 2025 10:00:00 GMT",
    categories = ["algorithms"],
    description = "<p>Kısa bir açıklama paragrafı burada yer alıyor, yeterince uzun.</p>",
    content = "",
  } = options;
  const tags = categories.map((category) => `<category><![CDATA[${category}]]></category>`).join("");
  return (
    `<item><title><![CDATA[${title}]]></title><description><![CDATA[${description}]]></description>` +
    `<link>${link}</link><guid isPermaLink="false">https://medium.com/p/abc123</guid>${tags}` +
    `<dc:creator><![CDATA[Melek]]></dc:creator><pubDate>${date}</pubDate>` +
    `<content:encoded><![CDATA[${content}]]></content:encoded></item>`
  );
};
const feed = (...items: string[]) =>
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title><![CDATA[Stories by Melek]]></title>${items.join("")}</channel></rss>`;

describe("mediumFeedUrl", () => {
  it("builds the feed address from a profile address, with or without a trailing slash", () => {
    expect(mediumFeedUrl("https://medium.com/@melek_sarisoy")).toBe("https://medium.com/feed/@melek_sarisoy");
    expect(mediumFeedUrl("  https://medium.com/@melek_sarisoy/ ")).toBe("https://medium.com/feed/@melek_sarisoy");
  });

  it("refuses everything that is not exactly a Medium profile address", () => {
    const bad = [
      "http://medium.com/@x",
      "https://evil.example/@x",
      "https://medium.com.evil.com/@x",
      "https://user.medium.com/@x",
      "https://medium.com/@",
      "https://medium.com/@x/extra",
      "https://medium.com/@x?y=1",
      "https://medium.com/@x#y",
      "https://medium.com/@x y",
      "https://medium.com/feed/@x",
    ];
    for (const value of bad) {
      expect(mediumFeedUrl(value), value).toBeNull();
    }
  });

  it("copes with missing values", () => {
    expect(mediumFeedUrl(null)).toBeNull();
    expect(mediumFeedUrl(undefined)).toBeNull();
    expect(mediumFeedUrl("")).toBeNull();
  });
});

describe("cleanMediumLink", () => {
  it("keeps Medium links and drops tracking parameters and fragments", () => {
    expect(cleanMediumLink("https://medium.com/@melek_sarisoy/yazi-abc123?source=rss-1------2#x")).toBe(
      "https://medium.com/@melek_sarisoy/yazi-abc123",
    );
    expect(cleanMediumLink("https://user.medium.com/p/123")).toBe("https://user.medium.com/p/123");
    expect(cleanMediumLink("https://medium.com/@melek_sarisoy/a-algoritmas%C4%B1nda-8-ta%C5%9F-problemi-94729b7a82a5")).toBe(
      "https://medium.com/@melek_sarisoy/a-algoritmas%C4%B1nda-8-ta%C5%9F-problemi-94729b7a82a5",
    );
  });

  it("refuses other protocols, other hosts, credentials, ports and garbage", () => {
    const bad = [
      "http://medium.com/@x/y",
      "javascript:alert(1)",
      "https://evil.example/x",
      "https://medium.com.evil.com/x",
      "https://notmedium.com/x",
      "https://evil.com/medium.com",
      "https://user:pw@medium.com/x",
      "https://medium.com:8443/x",
      "not a url",
      "",
    ];
    for (const value of bad) {
      expect(cleanMediumLink(value), value).toBeNull();
    }
  });
});

describe("text helpers", () => {
  it("decodes entities in a single pass and leaves invalid ones alone", () => {
    expect(decodeEntities("&amp;lt; &#x1F600; &#65; &#0; &#xD800; &unknown; &lt;b&gt;")).toBe(
      "&lt; 😀 A &#0; &#xD800; &unknown; <b>",
    );
  });

  it("strips tags, script and style blocks and collapses whitespace", () => {
    expect(stripHtml("<style>.x{}</style><p>Merhaba   <b>dünya</b></p><script>alert(1)</script><p>İkinci&nbsp;paragraf</p>")).toBe(
      "Merhaba dünya İkinci paragraf",
    );
  });
});

describe("parseMediumFeed", () => {
  it("reads titles, clean links, ISO dates, summaries and tags", () => {
    const posts = parseMediumFeed(
      feed(
        item({
          title: "A* Algoritması",
          link: "https://medium.com/@melek_sarisoy/a-abc?source=rss-1------2",
          date: "Wed, 29 Oct 2025 09:30:00 GMT",
          categories: ["algorithms", "artificial-intelligence"],
        }),
      ),
    );

    expect(posts).toEqual([
      {
        title: "A* Algoritması",
        href: "https://medium.com/@melek_sarisoy/a-abc",
        summary: "Kısa bir açıklama paragrafı burada yer alıyor, yeterince uzun.",
        publishedAt: "2025-10-29T09:30:00.000Z",
        tags: ["algorithms", "artificial intelligence"],
        image: null,
      },
    ]);
  });

  it("turns markup in titles into plain text", () => {
    const posts = parseMediumFeed(
      feed(
        item({ title: "<b>Hello</b> &amp; <i>welcome</i> &lt;3", link: "https://medium.com/@x/a" }),
        item({
          title: "<script>alert(1)</script>Gerçek başlık",
          link: "https://medium.com/@x/b",
          date: "Fri, 07 Nov 2025 11:00:00 GMT",
        }),
      ),
    );

    expect(posts.map((post) => post.title)).toEqual(["Gerçek başlık", "Hello & welcome <3"]);
  });

  it("takes the summary from the first real paragraph and truncates it at a word boundary", () => {
    const [post] = parseMediumFeed(
      feed(item({ description: `<p>Kısa.</p><p>${"kelime ".repeat(60)}</p>` })),
    );

    expect(post.summary).not.toContain("Kısa");
    expect(post.summary.startsWith("kelime ")).toBe(true);
    expect(post.summary.endsWith("kelime…")).toBe(true);
    expect(post.summary.length).toBeLessThanOrEqual(201);
  });

  it("skips items with unsafe links, bad dates or empty titles", () => {
    const posts = parseMediumFeed(
      feed(
        item({ title: "yabancı site", link: "https://evil.example/x" }),
        item({ title: "betik", link: "javascript:alert(1)" }),
        item({ title: "http", link: "http://medium.com/@x/y" }),
        item({ title: "tarihsiz", date: "not a date" }),
        item({ title: "   " }),
        item({ title: "Geçerli" }),
      ),
    );

    expect(posts.map((post) => post.title)).toEqual(["Geçerli"]);
  });

  it("returns the newest first and respects the limit", () => {
    const xml = feed(
      item({ title: "A", link: "https://medium.com/@x/a", date: "Sat, 01 Nov 2025 10:00:00 GMT" }),
      item({ title: "B", link: "https://medium.com/@x/b", date: "Fri, 07 Nov 2025 10:00:00 GMT" }),
      item({ title: "C", link: "https://medium.com/@x/c", date: "Thu, 30 Oct 2025 10:00:00 GMT" }),
    );

    expect(parseMediumFeed(xml).map((post) => post.title)).toEqual(["B", "A", "C"]);
    expect(parseMediumFeed(xml, 2).map((post) => post.title)).toEqual(["B", "A"]);
    expect(parseMediumFeed(xml, 0)).toEqual([]);
  });

  it("cleans the tags: no duplicates, no long ones, at most five", () => {
    const [post] = parseMediumFeed(
      feed(item({ categories: ["Java", "java", "spring-boot", "a_b", "x".repeat(41), "t5", "t6", "t7"] })),
    );

    expect(post.tags).toEqual(["Java", "spring boot", "a b", "t5", "t6"]);
  });

  it("returns nothing for garbage", () => {
    for (const garbage of ["", "not xml at all", "<rss><channel></channel></rss>", "<item><title>x</title>"]) {
      expect(parseMediumFeed(garbage), garbage).toEqual([]);
    }
  });
});

describe("cover images", () => {
  it("picks the first image from Medium's image servers and ignores tracking pixels and other sites", () => {
    const html =
      '<img src="https://evil.example/x.png"><img src="https://medium.com/_/stat?event=post.clientViewed&amp;referrerSource=full_rss&amp;postId=abc" width="1" height="1">' +
      '<figure><img alt="" src="https://miro.medium.com/v2/resize:fit:1024/1*abc.png" /></figure>';

    const [post] = parseMediumFeed(feed(item({ content: html })));

    expect(post.image).toBe("https://miro.medium.com/v2/resize:fit:1024/1*abc.png");
  });

  it("has no image when only unsafe or tracking images exist", () => {
    const html =
      '<img src="https://medium.com/_/stat?x=1"><img src="http://cdn-images-1.medium.com/x.png"><img src="javascript:alert(1)">';

    const [post] = parseMediumFeed(feed(item({ content: html })));

    expect(post.image).toBeNull();
  });

  it("accepts only https addresses on Medium's image servers", () => {
    expect(cleanCoverUrl("https://cdn-images-1.medium.com/max/1024/1*abc.png")).toBe("https://cdn-images-1.medium.com/max/1024/1*abc.png");
    expect(cleanCoverUrl("https://cdn-images-2.medium.com/x.png")).toBe("https://cdn-images-2.medium.com/x.png");
    expect(cleanCoverUrl("https://miro.medium.com/v2/x.png#frag")).toBe("https://miro.medium.com/v2/x.png");
    expect(cleanCoverUrl("https://miro.medium.com/a.png?x=1&amp;y=2")).toBe("https://miro.medium.com/a.png?x=1&y=2");
    const bad = [
      "",
      "javascript:alert(1)",
      "http://cdn-images-1.medium.com/x.png",
      "https://medium.com/_/stat?x=1",
      "https://evil.example/a.png",
      "https://cdn-images-1.medium.com.evil.com/a.png",
      "https://cdn-images-123.medium.com/a.png",
      "https://miro.medium.com:8443/a.png",
      "https://user:pw@miro.medium.com/a.png",
      `https://miro.medium.com/${"a".repeat(400)}.png`,
    ];
    for (const value of bad) {
      expect(cleanCoverUrl(value), value.slice(0, 60)).toBeNull();
    }
  });
});
