import { describe, expect, it } from "vitest";

import { ConfigIssueCode, parseConfig } from "./parse";

describe("parseConfig", () => {
  it("reads each step's page, with no page as null", () => {
    expect(
      parseConfig(`
steps:
  - page: infographic.html
  - page: https://example.com
  - {}
`),
    ).toEqual({
      ok: true,
      presentation: {
        steps: [
          { page: "infographic.html", camera: null },
          { page: "https://example.com", camera: null },
          { page: null, camera: null },
        ],
      },
    });
  });

  it("reports unknown keys and wrong values with their line", () => {
    expect(
      parseConfig(`
steps:
  - page: a.html
    spotlight: {circle: [50, 50, 10]}
  - page: ""
  - clear
theme: dark
`),
    ).toEqual({
      ok: false,
      issues: [
        {
          code: ConfigIssueCode.UnknownStepKey,
          step: 1,
          key: "spotlight",
          allowed: ["page"],
          line: 4,
        },
        { code: ConfigIssueCode.PageNotText, step: 2, line: 5 },
        { code: ConfigIssueCode.StepNotMapping, step: 3, line: 6 },
        { code: ConfigIssueCode.UnknownConfigKey, key: "theme", allowed: ["steps"], line: 7 },
      ],
    });
  });

  it("reports invalid YAML and undefined aliases with their line", () => {
    expect(parseConfig("steps:\n  - page: [a.html\n")).toEqual({
      ok: false,
      issues: [{ code: ConfigIssueCode.YamlSyntax, line: expect.any(Number) }],
    });
    expect(parseConfig("steps:\n  - page: *slide\n")).toEqual({
      ok: false,
      issues: [{ code: ConfigIssueCode.YamlSyntax, line: 2 }],
    });
  });
});
