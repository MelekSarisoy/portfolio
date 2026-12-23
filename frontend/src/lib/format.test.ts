import { describe, expect, it } from "vitest";
import { collectTechnologies, initialsOf } from "./format";

describe("initialsOf", () => {
  it("uses the first letters of the first and the last word", () => {
    expect(initialsOf("Melek Sarısoy")).toBe("MS");
    expect(initialsOf("Ali Veli Deli")).toBe("AD");
  });

  it("handles a single word, extra spaces and an empty name", () => {
    expect(initialsOf("  ada  ")).toBe("A");
    expect(initialsOf("")).toBe("?");
    expect(initialsOf("   ")).toBe("?");
  });

  it("uppercases Turkish letters correctly", () => {
    expect(initialsOf("ibrahim ışık")).toBe("İI");
    expect(initialsOf("özge çelik")).toBe("ÖÇ");
  });

  it("does not split characters outside the basic plane", () => {
    expect(initialsOf("😀 Ada")).toBe("😀A");
  });
});

describe("collectTechnologies", () => {
  it("merges projects without duplicates, keeping the order and the first spelling", () => {
    const projects = [{ technologies: ["Java", "Spring Boot"] }, { technologies: ["java", "Docker", "SPRING BOOT"] }];

    expect(collectTechnologies(projects)).toEqual(["Java", "Spring Boot", "Docker"]);
  });

  it("trims entries and ignores blank ones", () => {
    expect(collectTechnologies([{ technologies: ["  Go ", "", "  "] }])).toEqual(["Go"]);
  });

  it("stops at the limit", () => {
    const many = [{ technologies: Array.from({ length: 20 }, (_, index) => `T${index}`) }];

    expect(collectTechnologies(many, 5)).toEqual(["T0", "T1", "T2", "T3", "T4"]);
    expect(collectTechnologies(many)).toHaveLength(12);
  });

  it("returns an empty list when there is nothing to collect", () => {
    expect(collectTechnologies([])).toEqual([]);
  });
});
