import { describe, expect, it } from "vitest";
import { AdminApiError } from "./admin-http";
import {
  estimateReadingMinutes,
  formFromPost,
  formsEqual,
  fromLocalInputValue,
  mapServerErrors,
  parseTags,
  toLocalInputValue,
  toPostRequest,
  validatePostForm,
  visibilityHint,
  type PostFormValues,
} from "./admin-posts";
import type { AdminPost } from "./admin-types";

const validForm = (): PostFormValues => ({
  title: "Merhaba",
  slug: "",
  summary: "Kısa özet",
  contentMarkdown: "# İçerik",
  coverImageUrl: "",
  language: "tr",
  status: "DRAFT",
  publishedAtLocal: "",
  tagsText: "",
});

const samplePost = (): AdminPost => ({
  id: 5,
  slug: "merhaba",
  title: "Merhaba",
  summary: "özet",
  contentMarkdown: "# a",
  coverImageUrl: null,
  status: "PUBLISHED",
  visibility: "LIVE",
  publishedAt: "2026-12-16T10:05:00Z",
  language: "tr",
  readingMinutes: 1,
  tags: [
    { slug: "java", name: "Java" },
    { slug: "spring-boot", name: "Spring Boot" },
  ],
  createdAt: "2026-12-15T09:00:00Z",
  updatedAt: "2026-12-16T10:05:00Z",
});

describe("local date helpers", () => {
  it("turns a local input value into a UTC instant using the given offset", () => {
    expect(fromLocalInputValue("2026-12-16T13:05", -180)).toBe("2026-12-16T10:05:00.000Z");
    expect(fromLocalInputValue("2026-12-16T01:30", 300)).toBe("2026-12-16T06:30:00.000Z");
  });

  it("turns an instant into a local input value", () => {
    expect(toLocalInputValue("2026-12-16T10:05:00Z", -180)).toBe("2026-12-16T13:05");
    expect(toLocalInputValue("2026-12-16T23:30:00Z", -180)).toBe("2026-12-17T02:30");
  });

  it("round-trips", () => {
    const local = "2027-03-01T09:45";

    expect(toLocalInputValue(fromLocalInputValue(local, -180) as string, -180)).toBe(local);
  });

  it("rejects impossible or malformed values", () => {
    for (const value of ["2026-02-31T10:00", "2026-12-16T24:00", "2026-12-16T10:61", "garbage", "", "2026-12-16"]) {
      expect(fromLocalInputValue(value, 0), value).toBeNull();
    }
    expect(toLocalInputValue("not a date", 0)).toBe("");
  });
});

describe("parseTags", () => {
  it("splits on commas and line breaks, trims and collapses spaces", () => {
    expect(parseTags(" Java ,  Spring   Boot\nDocker ")).toEqual(["Java", "Spring Boot", "Docker"]);
  });

  it("drops empty entries and case-insensitive duplicates, keeping the first spelling", () => {
    expect(parseTags("Java, , java, JAVA, Go,")).toEqual(["Java", "Go"]);
    expect(parseTags("")).toEqual([]);
  });
});

describe("estimateReadingMinutes", () => {
  it("is at least one minute and rounds up per 200 words", () => {
    expect(estimateReadingMinutes("")).toBe(1);
    expect(estimateReadingMinutes("kısa")).toBe(1);
    expect(estimateReadingMinutes("kelime ".repeat(200))).toBe(1);
    expect(estimateReadingMinutes("kelime ".repeat(201))).toBe(2);
    expect(estimateReadingMinutes("kelime ".repeat(450))).toBe(3);
  });
});

describe("validatePostForm", () => {
  it("accepts a complete valid form", () => {
    expect(validatePostForm(validForm())).toEqual({});
  });

  it("requires a title, a summary and some content", () => {
    const errors = validatePostForm({ ...validForm(), title: "  ", summary: "", contentMarkdown: "   \n" });

    expect(Object.keys(errors).sort()).toEqual(["contentMarkdown", "summary", "title"]);
  });

  it("limits the length of the text fields", () => {
    const errors = validatePostForm({ ...validForm(), title: "a".repeat(301), summary: "b".repeat(1001) });

    expect(Object.keys(errors).sort()).toEqual(["summary", "title"]);
  });

  it("validates the slug", () => {
    for (const good of ["", "my-post", "a", "post-2026", "a1-b2-c3"]) {
      expect(validatePostForm({ ...validForm(), slug: good }).slug, good).toBeUndefined();
    }
    for (const bad of ["My-Post", "-a", "a-", "a--b", "a b", "ş-a", "a_b"]) {
      expect(validatePostForm({ ...validForm(), slug: bad }).slug, bad).toBeDefined();
    }
  });

  it("validates the cover image address", () => {
    for (const good of ["", "https://example.com/a.png", "/api/public/media/x.png"]) {
      expect(validatePostForm({ ...validForm(), coverImageUrl: good }).coverImageUrl, good).toBeUndefined();
    }
    const bad = ["javascript:alert(1)", "//evil.example/x.png", "http://example.com/x.png", "relative/path.png", "https://exa mple.com"];
    for (const value of bad) {
      expect(validatePostForm({ ...validForm(), coverImageUrl: value }).coverImageUrl, value).toBeDefined();
    }
  });

  it("allows at most ten tags of fifty characters each", () => {
    const eleven = Array.from({ length: 11 }, (_, index) => `etiket${index}`).join(", ");

    expect(validatePostForm({ ...validForm(), tagsText: eleven }).tags).toBeDefined();
    expect(validatePostForm({ ...validForm(), tagsText: "x".repeat(51) }).tags).toBeDefined();
    expect(validatePostForm({ ...validForm(), tagsText: "a, b, c" }).tags).toBeUndefined();
  });

  it("checks the publish date only for published posts and the language always", () => {
    const garbage = "2026-02-31T10:00";

    expect(validatePostForm({ ...validForm(), status: "DRAFT", publishedAtLocal: garbage }).publishedAt).toBeUndefined();
    expect(validatePostForm({ ...validForm(), status: "PUBLISHED", publishedAtLocal: garbage }).publishedAt).toBeDefined();
    expect(validatePostForm({ ...validForm(), status: "PUBLISHED", publishedAtLocal: "" }).publishedAt).toBeUndefined();
    expect(validatePostForm({ ...validForm(), language: "turkish" }).language).toBeDefined();
  });
});

describe("toPostRequest", () => {
  it("trims text and leaves out empty optional fields", () => {
    const body = toPostRequest({
      ...validForm(),
      title: "  Başlık  ",
      summary: " özet ",
      slug: "  ",
      coverImageUrl: " ",
      tagsText: " Java, , spring boot ,java",
    });

    expect(body).toEqual({
      title: "Başlık",
      summary: "özet",
      contentMarkdown: "# İçerik",
      language: "tr",
      status: "DRAFT",
      tags: ["Java", "spring boot"],
    });
    expect("slug" in body).toBe(false);
    expect("coverImageUrl" in body).toBe(false);
  });

  it("keeps the content exactly as typed", () => {
    const content = "  girintili satır\n\n\n    kod bloğu\n";

    expect(toPostRequest({ ...validForm(), contentMarkdown: content }).contentMarkdown).toBe(content);
  });

  it("sends the publish date only for published posts that have one", () => {
    const local = "2026-12-16T13:05";

    expect(toPostRequest({ ...validForm(), status: "DRAFT", publishedAtLocal: local }).publishedAt).toBeUndefined();
    expect(toPostRequest({ ...validForm(), status: "PUBLISHED", publishedAtLocal: local }).publishedAt).toBe(
      fromLocalInputValue(local),
    );
    expect(toPostRequest({ ...validForm(), status: "PUBLISHED", publishedAtLocal: "" }).publishedAt).toBeUndefined();
  });
});

describe("formFromPost and formsEqual", () => {
  it("maps a published post to form values", () => {
    const form = formFromPost(samplePost());

    expect(form).toMatchObject({
      title: "Merhaba",
      slug: "merhaba",
      coverImageUrl: "",
      status: "PUBLISHED",
      tagsText: "Java, Spring Boot",
    });
    expect(form.publishedAtLocal).toBe(toLocalInputValue("2026-12-16T10:05:00Z"));
  });

  it("leaves the date empty for drafts", () => {
    const draft: AdminPost = { ...samplePost(), status: "DRAFT", visibility: "DRAFT", publishedAt: null };

    expect(formFromPost(draft).publishedAtLocal).toBe("");
  });

  it("detects any difference between two forms", () => {
    const form = validForm();

    expect(formsEqual(form, { ...form })).toBe(true);
    for (const key of Object.keys(form) as (keyof PostFormValues)[]) {
      const changed = { ...form, [key]: key === "status" ? "PUBLISHED" : `${form[key]}x` };
      expect(formsEqual(form, changed as PostFormValues), key).toBe(false);
    }
  });
});

describe("visibilityHint", () => {
  const now = Date.parse("2026-12-16T12:00:00Z");

  it("explains drafts, scheduled posts, live posts and invalid dates", () => {
    expect(visibilityHint("DRAFT", "", now)).toContain("Draft");
    expect(visibilityHint("PUBLISHED", "", now)).toContain("Live");
    expect(visibilityHint("PUBLISHED", "2027-01-01T00:00", now)).toContain("Scheduled");
    expect(visibilityHint("PUBLISHED", "2020-01-01T00:00", now)).toContain("already passed");
    expect(visibilityHint("PUBLISHED", "2026-02-31T10:00", now)).toContain("valid date");
  });
});

describe("mapServerErrors", () => {
  it("maps field errors and folds tags[n] into tags, ignoring unknown fields", () => {
    const error = new AdminApiError(400, "Validation failed", {
      title: "boş değer olamaz",
      "tags[0]": "çok uzun",
      unknownField: "x",
    });

    const { fields, general } = mapServerErrors(error);

    expect(fields).toEqual({ title: "boş değer olamaz", tags: "çok uzun" });
    expect(general).toBeNull();
  });

  it("treats a conflict as a problem with the address", () => {
    const { fields, general } = mapServerErrors(new AdminApiError(409, "Slug already in use"));

    expect(fields.slug).toContain("already used");
    expect(general).toBeNull();
  });

  it("falls back to general messages", () => {
    expect(mapServerErrors(new AdminApiError(404)).general).toContain("no longer exists");
    expect(mapServerErrors(new AdminApiError(400, "Title cannot be turned into a slug; provide one")).general).toContain(
      "slug",
    );
    expect(mapServerErrors(new AdminApiError(500)).general).toContain("could not be saved");
  });
});
