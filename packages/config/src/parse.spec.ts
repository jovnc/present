import { CameraEntrance, CameraKeyword, PageEntranceType, Side, SLIDE } from "@present/core";
import { describe, expect, it } from "vitest";

import { ConfigIssueCode } from "./issues/codes";
import { parseConfig } from "./parse";

describe("parseConfig", () => {
  it("reads each step's page and its entrance, with no page as null", () => {
    expect(
      parseConfig(`
steps:
  - page: infographic.html
  - page: https://example.com
  - {}
  - page: {to: growing.html, entrance: load}
  - page:
      to: code.html
      entrance: push
      from: left
  - page: {to: chart.html, entrance: push}
`),
    ).toEqual({
      ok: true,
      presentation: {
        steps: [
          { page: { to: "infographic.html", entrance: SLIDE }, camera: null },
          { page: { to: "https://example.com", entrance: SLIDE }, camera: null },
          { page: null, camera: null },
          {
            page: { to: "growing.html", entrance: { type: PageEntranceType.Load } },
            camera: null,
          },
          {
            page: { to: "code.html", entrance: { type: PageEntranceType.Push, from: Side.Left } },
            camera: null,
          },
          {
            page: { to: "chart.html", entrance: { type: PageEntranceType.Push, from: Side.Right } },
            camera: null,
          },
        ],
      },
    });
  });

  it("reports each page mistake with its line", () => {
    expect(
      parseConfig(`
steps:
  - page: {to: a.html, entrance: load}
  - page: {entrance: load}
  - page: {to: b.html, zoom: 2}
  - page: {to: c.html, entrance: fade}
  - page: {to: d.html, from: left}
  - page: {to: e.html, entrance: push, from: top}
  - page: {to: e.html, entrance: slide}
`),
    ).toEqual({
      ok: false,
      issues: [
        { code: ConfigIssueCode.PageNotValid, step: 2, line: 4 },
        {
          code: ConfigIssueCode.UnknownPageKey,
          step: 3,
          key: "zoom",
          allowed: ["to", "entrance", "from"],
          line: 5,
        },
        { code: ConfigIssueCode.PageEntranceNotValid, step: 4, line: 6 },
        { code: ConfigIssueCode.FromNotValid, step: 5, line: 7 },
        { code: ConfigIssueCode.FromNotValid, step: 6, line: 8 },
      ],
    });
    expect(
      parseConfig(`
steps:
  - page: {to: a.html, entrance: load}
  - page: {to: b.html, entrance: push}
  - page: {to: b.html, entrance: slide}
`),
    ).toEqual({
      ok: false,
      issues: [
        { code: ConfigIssueCode.EntranceWithoutPageChange, step: 1, line: 3 },
        { code: ConfigIssueCode.EntranceWithoutPageChange, step: 3, line: 5 },
      ],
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
          allowed: ["page", "camera"],
          line: 4,
        },
        { code: ConfigIssueCode.PageNotValid, step: 2, line: 5 },
        { code: ConfigIssueCode.StepNotMapping, step: 3, line: 6 },
        { code: ConfigIssueCode.UnknownConfigKey, key: "theme", allowed: ["steps"], line: 7 },
      ],
    });
  });

  it("reads a camera as a keyword, a box, a fit or a name given earlier on its page", () => {
    const chart = { box: { left: 10, top: 55, size: 40 } };
    expect(
      parseConfig(`
steps:
  - page: report.html
  - camera: {name: chart, box: [10, 55, 40]}
  - camera: {fit: [0, 120, 100, 30], entrance: fade}
  - camera: chart
  - camera: {to: bottom, entrance: appear}
`),
    ).toEqual({
      ok: true,
      presentation: {
        steps: [
          { page: { to: "report.html", entrance: SLIDE }, camera: null },
          { page: null, camera: { shot: chart, entrance: CameraEntrance.Glide } },
          {
            page: null,
            camera: {
              shot: { fit: { left: 0, top: 120, width: 100, height: 30 } },
              entrance: CameraEntrance.Fade,
            },
          },
          { page: null, camera: { shot: chart, entrance: CameraEntrance.Glide } },
          {
            page: null,
            camera: { shot: { keyword: CameraKeyword.Bottom }, entrance: CameraEntrance.Appear },
          },
        ],
      },
    });
  });

  it("reports each camera mistake with its line", () => {
    expect(
      parseConfig(`
steps:
  - camera: 5
  - camera: {to: top, box: [0, 0, 50]}
  - camera: {name: top, box: [0, 0, 50]}
  - camera: {name: chart, to: top}
  - camera: {box: [0, 0, 0]}
  - camera: {fit: [0, 0, 40]}
  - camera: {to: top, entrance: spin}
  - camera: {to: top, stay: true}
`),
    ).toEqual({
      ok: false,
      issues: [
        { code: ConfigIssueCode.CameraNotValid, step: 1, line: 3 },
        { code: ConfigIssueCode.CameraNotValid, step: 2, line: 4 },
        { code: ConfigIssueCode.CameraNameNotValid, step: 3, line: 5 },
        { code: ConfigIssueCode.NameWithoutArea, step: 4, line: 6 },
        { code: ConfigIssueCode.BoxNotValid, step: 5, line: 7 },
        { code: ConfigIssueCode.FitNotValid, step: 6, line: 8 },
        { code: ConfigIssueCode.CameraEntranceNotValid, step: 7, line: 9 },
        {
          code: ConfigIssueCode.UnknownCameraKey,
          step: 8,
          key: "stay",
          allowed: ["name", "to", "box", "fit", "entrance"],
          line: 10,
        },
      ],
    });
  });

  it("reports a camera sent to a name that its page hasn't given", () => {
    expect(
      parseConfig(`
steps:
  - page: a.html
    camera: {name: chart, box: [10, 55, 40]}
  - page: b.html
  - camera: {to: chart, entrance: fade}
  - camera: chrat
`),
    ).toEqual({
      ok: false,
      issues: [
        { code: ConfigIssueCode.UnknownCameraName, step: 3, name: "chart", line: 6 },
        { code: ConfigIssueCode.UnknownCameraName, step: 4, name: "chrat", line: 7 },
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
