import { parseConfig } from "@present/config";
import { describe, expect, it } from "vitest";

import { migrateYaml } from "./main";

function notYet(line: number, issue: string) {
  return { line, message: `present can't open this yet: ${issue}.` };
}

describe("migrateYaml", () => {
  it("turns zooms into cameras and moves a page's entrance into the page", () => {
    const { text, warnings } = migrateYaml(`# Sales review
steps:
  - page: report.html
  - zoom chart: {rect: [10, 55, 40, 40]}
  - zoom: {rect: [0, 120, 100, 30], entrance: fade}
  - zoom: {rect: &crop [0, 0, 50, 30]}
  - zoom: chart
  - zoom:
      to: bottom
      entrance: appear
  - page: growing.html
    entrance: load
  - page: code.html
    entrance: push
    from: left
`);
    expect(text).toMatchInlineSnapshot(`
      "# Sales review
      steps:
        - page: report.html
        - camera: {name: chart, box: [10, 55, 40]}
        - camera: {fit: [0, 120, 100, 30], entrance: fade}
        - camera: {fit: &crop [0, 0, 50, 30]}
        - camera: chart
        - camera:
            to: bottom
            entrance: appear
        - page: {to: growing.html, entrance: load}
        - page:
            to: code.html
            entrance: push
            from: left
      "
    `);
    expect(warnings).toEqual([]);
    expect(parseConfig(text).ok).toBe(true);
  });

  it("leaves what present can't open yet as it is, with a warning on its line", () => {
    const { text, warnings } = migrateYaml(`steps:
  - page: deck.pdf
  - zoom: {pdf-page: 2, entrance: push, from: left}
  - zoom prices: {rect: [0, -3, 50, 50], pin: {heading: Prices}}
  - zoom: {rect: &total [0, 50, 40, 40]}
    spotlight: {rect: *total}
  - camera: top
    zoom: bottom
  - zoom: {rect: [0, 0, 40, &side 40]}
  - zoom: {rect: [0, 0, 80, *side]}
`);
    expect(text).toMatchInlineSnapshot(`
      "steps:
        - page: deck.pdf
        - camera: {pdf-page: 2, entrance: push, from: left}
        - camera: {name: prices, box: [0, -3, 50], pin: {heading: Prices}}
        - zoom: {rect: &total [0, 50, 40, 40]}
          spotlight: {rect: *total}
        - camera: top
          zoom: bottom
        - zoom: {rect: [0, 0, 40, &side 40]}
        - zoom: {rect: [0, 0, 80, *side]}
      "
    `);
    expect(warnings).toEqual([
      notYet(3, "cameraEntranceNotValid"),
      notYet(3, `unknownCameraKey "pdf-page"`),
      notYet(3, `unknownCameraKey "from"`),
      notYet(4, `unknownCameraKey "pin"`),
      { line: 5, message: `"zoom" shares a YAML anchor with another step, so it's left as it is.` },
      notYet(5, `unknownStepKey "zoom"`),
      notYet(6, `unknownStepKey "spotlight"`),
      { line: 8, message: `The step already has a "camera", so "zoom" is left as it is.` },
      notYet(8, `unknownStepKey "zoom"`),
      { line: 9, message: `"zoom" shares a YAML anchor with another step, so it's left as it is.` },
      notYet(9, `unknownStepKey "zoom"`),
      {
        line: 10,
        message: `"zoom" shares a YAML anchor with another step, so it's left as it is.`,
      },
      notYet(10, `unknownStepKey "zoom"`),
    ]);
  });
});
