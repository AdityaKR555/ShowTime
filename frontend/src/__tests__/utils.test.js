import { describe, expect, it } from "vitest";
import { buildAnswersPayload, validateAnswers } from "@/components/events/DynamicField";
import { getVideoEmbed } from "@/utils/landing";

describe("validateAnswers", () => {
  const fields = [
    { label: "Name", name: "name", type: "text", required: true, minLength: 3, maxLength: 6 },
    { label: "Age", name: "age", type: "number", min: 18, max: 60 },
    { label: "CV", name: "cv", type: "file", required: true },
  ];

  it("passes valid answers", () => {
    expect(validateAnswers(fields, { name: "Aarav", age: "30", cv: "https://x.com/a.pdf" })).toEqual({});
  });
  it("reports required, length and range problems", () => {
    const errors = validateAnswers(fields, { name: "Al", age: "10", cv: "" });
    expect(errors.name).toMatch(/at least 3/);
    expect(errors.age).toMatch(/at least 18/);
    expect(errors.cv).toMatch(/required/);
    expect(validateAnswers(fields, { name: "Toolongname", age: "99", cv: "u" })).toMatchObject({ name: expect.stringMatching(/at most 6/), age: expect.stringMatching(/at most 60/) });
  });
  it("builds a payload with numbers and no empty optional values", () => {
    expect(buildAnswersPayload(fields, { name: " Aarav ", age: "30", cv: "" })).toEqual({ name: "Aarav", age: 30 });
  });
});

describe("getVideoEmbed", () => {
  it("handles YouTube, Vimeo, files and plain links", () => {
    expect(getVideoEmbed("https://youtu.be/abc123")).toEqual({ kind: "iframe", src: "https://www.youtube.com/embed/abc123" });
    expect(getVideoEmbed("https://www.youtube.com/watch?v=abc123").src).toBe("https://www.youtube.com/embed/abc123");
    expect(getVideoEmbed("https://vimeo.com/12345").src).toBe("https://player.vimeo.com/video/12345");
    expect(getVideoEmbed("https://cdn.example.com/a.mp4").kind).toBe("video");
    expect(getVideoEmbed("https://example.com/page").kind).toBe("link");
    expect(getVideoEmbed("")).toBeNull();
    expect(getVideoEmbed("nonsense")).toBeNull();
  });
});
