import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { type ParsedConfig, parseConfig } from "./parse";

function parsed(text: string) {
  const result = parseConfig(text);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result;
}

function errors(text: string) {
  const result: ParsedConfig = parseConfig(text);
  if (result.ok) throw new Error("expected errors");
  return result.errors;
}

describe("parseConfig", () => {
  it("reads a full presentation, listing what it doesn't support yet", () => {
    const { presentation, unsupported } = parsed(
      readFileSync(new URL("fixtures/coffee.yaml", import.meta.url), "utf8"),
    );
    const [title, , chart] = presentation.steps;

    expect(presentation.steps).toHaveLength(11);
    expect(title).toMatchObject({
      name: "title",
      description: "What the talk is about",
      page: "infographic.html",
      notes: "Welcome everyone\n* Ask who has had a coffee today",
    });
    expect(chart?.elements).toEqual([
      {
        kind: "camera",
        effect: "glide",
        target: {
          to: "area",
          area: { left: -1.4, top: 52, width: 75.8, height: 48.1 },
          name: null,
        },
      },
    ]);
    expect(unsupported).toContainEqual({ key: "spotlight", line: 11 });
    expect(unsupported).toContainEqual({ key: "snapshot", line: 44 });
  });

  it("reads each camera form", () => {
    const { presentation } = parsed(`
steps:
  - page: a.html
    zoom chart: {rect: [10, 50, 40, 40]}
  - zoom: {to: bottom, entrance: appear}
  - zoom: {rect: [0, 0, 50, 50], entrance: fade}
  - zoom: chart
`);
    expect(presentation.steps.map((step) => step.elements[0]?.target)).toEqual([
      { to: "area", area: { left: 10, top: 50, width: 40, height: 40 }, name: "chart" },
      { to: "bottom" },
      { to: "area", area: { left: 0, top: 0, width: 50, height: 50 }, name: null },
      { to: "named", name: "chart" },
    ]);
    expect(presentation.steps.map((step) => step.elements[0]?.effect)).toEqual([
      "glide",
      "appear",
      "fade",
      "glide",
    ]);
  });

  it("takes a step's description from the comments above it and on its first line", () => {
    const { presentation } = parsed(`
steps:
  # Opening
  - name: intro # the title
  - zoom: top # back to the top
  # Above
  - zoom: bottom # about the zoom, not the step
`);
    expect(presentation.steps.map((step) => step.description)).toEqual([
      "Opening the title",
      "back to the top",
      "Above",
    ]);
  });

  it("resolves named pages to their locations", () => {
    const { presentation } = parsed(`
pages:
  notes: notes.pdf
steps:
  - page: notes
  - page: https://example.com
`);
    expect(presentation.steps.map((step) => step.page)).toEqual([
      "notes.pdf",
      "https://example.com",
    ]);
  });

  it("reports mistakes with their line", () => {
    expect(
      errors(`
steps:
  - zoom: {rect: [10, 20, 0, 5]}
  - zoom top: {rect: [0, 0, 50, 50]}
  - zoom chart: bottom
  - spotlights: {circle: [1, 2, 3]}
`),
    ).toEqual([
      {
        message: expect.stringContaining('zoom "rect" must be [left, top, width, height]'),
        line: 3,
      },
      { message: expect.stringContaining('"top", which is a camera keyword'), line: 4 },
      { message: expect.stringContaining("only a zoom area can be named"), line: 5 },
      { message: 'Step 4 has an unknown key "spotlights".', line: 6 },
    ]);
  });

  it("reports a zoom back to a name its page doesn't have", () => {
    expect(
      errors(`
steps:
  - page: a.html
    zoom chart: {rect: [10, 50, 40, 40]}
  - page: b.html
  - zoom: chart
`),
    ).toEqual([{ message: expect.stringContaining('Step 3 zooms back to "chart"'), line: 6 }]);
  });

  it("reports invalid YAML with its line", () => {
    expect(errors("steps:\n  - zoom: [1, 2\n")).toEqual([
      { message: expect.any(String), line: expect.any(Number) },
    ]);
  });
});
