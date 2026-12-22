import { describe, expect, it } from "vitest";
import { AdminApiError } from "./admin-http";
import {
  emptyProjectForm,
  formFromProject,
  mapProjectServerErrors,
  parseSortOrder,
  projectFormsEqual,
  toProjectRequest,
  validateProjectForm,
  type ProjectFormValues,
} from "./admin-projects";
import type { AdminProject } from "./admin-types";

const validForm = (): ProjectFormValues => ({
  title: "Portföy",
  slug: "",
  summary: "Özet",
  descriptionMarkdown: "# Açıklama",
  coverImageUrl: "",
  githubUrl: "",
  demoUrl: "",
  featured: false,
  sortOrderText: "0",
  published: false,
  technologiesText: "",
});

const sampleProject = (): AdminProject => ({
  id: 3,
  slug: "portfolio-site",
  title: "Portföy",
  summary: "özet",
  descriptionMarkdown: "# a",
  coverImageUrl: null,
  githubUrl: "https://github.com/MelekSarisoy/portfolio",
  demoUrl: null,
  featured: true,
  sortOrder: 4,
  published: true,
  technologies: ["Java", "Spring Boot"],
  createdAt: "2026-12-15T09:00:00Z",
  updatedAt: "2026-12-16T10:05:00Z",
});

describe("parseSortOrder", () => {
  it("accepts whole numbers from 0 to 10000 and ignores surrounding spaces", () => {
    expect(parseSortOrder("0")).toBe(0);
    expect(parseSortOrder("7")).toBe(7);
    expect(parseSortOrder("10000")).toBe(10000);
    expect(parseSortOrder("  42 ")).toBe(42);
  });

  it("rejects anything else", () => {
    for (const value of ["", " ", "abc", "-1", "1.5", "10001", "1e3", "123456", "+5"]) {
      expect(parseSortOrder(value), value).toBeNull();
    }
  });
});

describe("validateProjectForm", () => {
  it("accepts a complete valid form", () => {
    expect(validateProjectForm(validForm())).toEqual({});
  });

  it("requires a title, a summary and a description", () => {
    const errors = validateProjectForm({ ...validForm(), title: "  ", summary: "", descriptionMarkdown: "  \n" });

    expect(Object.keys(errors).sort()).toEqual(["descriptionMarkdown", "summary", "title"]);
  });

  it("limits the length of the text fields", () => {
    const errors = validateProjectForm({ ...validForm(), title: "a".repeat(301), summary: "b".repeat(1001) });

    expect(Object.keys(errors).sort()).toEqual(["summary", "title"]);
  });

  it("validates the slug", () => {
    for (const good of ["", "my-project", "a", "project-2026"]) {
      expect(validateProjectForm({ ...validForm(), slug: good }).slug, good).toBeUndefined();
    }
    for (const bad of ["My-Project", "-a", "a-", "a--b", "a b", "ş-a", "a_b"]) {
      expect(validateProjectForm({ ...validForm(), slug: bad }).slug, bad).toBeDefined();
    }
  });

  it("requires https for the repository and demo addresses", () => {
    for (const field of ["githubUrl", "demoUrl"] as const) {
      for (const good of ["", "https://github.com/MelekSarisoy/portfolio"]) {
        expect(validateProjectForm({ ...validForm(), [field]: good })[field], good).toBeUndefined();
      }
      const bad = ["http://github.com/x", "javascript:alert(1)", "ftp://x.y", "github.com/x/y", "https://exa mple.com"];
      for (const value of bad) {
        expect(validateProjectForm({ ...validForm(), [field]: value })[field], value).toBeDefined();
      }
    }
  });

  it("validates the cover image address", () => {
    for (const good of ["", "https://example.com/a.png", "/api/public/media/x.png"]) {
      expect(validateProjectForm({ ...validForm(), coverImageUrl: good }).coverImageUrl, good).toBeUndefined();
    }
    for (const bad of ["javascript:alert(1)", "//evil.example/x.png", "http://example.com/x.png", "relative.png"]) {
      expect(validateProjectForm({ ...validForm(), coverImageUrl: bad }).coverImageUrl, bad).toBeDefined();
    }
  });

  it("allows at most fifteen technologies of fifty characters each", () => {
    const sixteen = Array.from({ length: 16 }, (_, index) => `tech${index}`).join(", ");

    expect(validateProjectForm({ ...validForm(), technologiesText: sixteen }).technologies).toBeDefined();
    expect(validateProjectForm({ ...validForm(), technologiesText: "x".repeat(51) }).technologies).toBeDefined();
    expect(validateProjectForm({ ...validForm(), technologiesText: "Java, Docker" }).technologies).toBeUndefined();
  });

  it("validates the sort order", () => {
    for (const good of ["0", "7", "10000"]) {
      expect(validateProjectForm({ ...validForm(), sortOrderText: good }).sortOrder, good).toBeUndefined();
    }
    for (const bad of ["", "abc", "-1", "1.5", "10001"]) {
      expect(validateProjectForm({ ...validForm(), sortOrderText: bad }).sortOrder, bad).toBeDefined();
    }
  });
});

describe("toProjectRequest", () => {
  it("trims text, parses the numbers and technologies, and leaves out empty optional fields", () => {
    const body = toProjectRequest({
      ...validForm(),
      title: "  Başlık  ",
      summary: " özet ",
      slug: " ",
      githubUrl: " ",
      coverImageUrl: " ",
      sortOrderText: " 12 ",
      technologiesText: "Java, , go ,JAVA",
      featured: true,
    });

    expect(body).toEqual({
      title: "Başlık",
      summary: "özet",
      descriptionMarkdown: "# Açıklama",
      featured: true,
      sortOrder: 12,
      published: false,
      technologies: ["Java", "go"],
    });
    for (const key of ["slug", "githubUrl", "demoUrl", "coverImageUrl"]) {
      expect(key in body, key).toBe(false);
    }
  });

  it("keeps the description exactly as typed", () => {
    const text = "  girintili satır\n\n\n    kod bloğu\n";

    expect(toProjectRequest({ ...validForm(), descriptionMarkdown: text }).descriptionMarkdown).toBe(text);
  });

  it("sends the optional addresses when they are filled in", () => {
    const body = toProjectRequest({
      ...validForm(),
      slug: " my-project ",
      githubUrl: " https://github.com/x/y ",
      demoUrl: "https://demo.example.com",
      coverImageUrl: "/api/public/media/a.png",
    });

    expect(body).toMatchObject({
      slug: "my-project",
      githubUrl: "https://github.com/x/y",
      demoUrl: "https://demo.example.com",
      coverImageUrl: "/api/public/media/a.png",
    });
  });
});

describe("project form helpers", () => {
  it("maps a project to form values", () => {
    expect(formFromProject(sampleProject())).toEqual({
      title: "Portföy",
      slug: "portfolio-site",
      summary: "özet",
      descriptionMarkdown: "# a",
      coverImageUrl: "",
      githubUrl: "https://github.com/MelekSarisoy/portfolio",
      demoUrl: "",
      featured: true,
      sortOrderText: "4",
      published: true,
      technologiesText: "Java, Spring Boot",
    });
  });

  it("starts with an empty form that is hidden and sorted first", () => {
    const form = emptyProjectForm();

    expect(form.published).toBe(false);
    expect(form.featured).toBe(false);
    expect(form.sortOrderText).toBe("0");
    expect(form.title).toBe("");
  });

  it("detects any difference between two forms", () => {
    const form = validForm();

    expect(projectFormsEqual(form, { ...form })).toBe(true);
    for (const key of Object.keys(form) as (keyof ProjectFormValues)[]) {
      const value = form[key];
      const changed = { ...form, [key]: typeof value === "boolean" ? !value : `${value}x` };
      expect(projectFormsEqual(form, changed as ProjectFormValues), key).toBe(false);
    }
  });
});

describe("mapProjectServerErrors", () => {
  it("maps field errors and folds technologies[n] into technologies, ignoring unknown fields", () => {
    const error = new AdminApiError(400, "Validation failed", {
      title: "boş değer olamaz",
      "technologies[2]": "çok uzun",
      githubUrl: "geçersiz",
      unknownField: "x",
    });

    const { fields, general } = mapProjectServerErrors(error);

    expect(fields).toEqual({ title: "boş değer olamaz", technologies: "çok uzun", githubUrl: "geçersiz" });
    expect(general).toBeNull();
  });

  it("treats a conflict as a problem with the address", () => {
    const { fields, general } = mapProjectServerErrors(new AdminApiError(409, "Slug already in use"));

    expect(fields.slug).toContain("already used");
    expect(general).toBeNull();
  });

  it("falls back to general messages", () => {
    expect(mapProjectServerErrors(new AdminApiError(404)).general).toContain("no longer exists");
    expect(mapProjectServerErrors(new AdminApiError(400, "Title cannot be turned into a slug; provide one")).general).toContain(
      "slug",
    );
    expect(mapProjectServerErrors(new AdminApiError(500)).general).toContain("could not be saved");
  });
});
