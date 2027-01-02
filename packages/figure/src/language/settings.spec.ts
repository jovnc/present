import { describe, expect, it } from "vitest";

import { run } from "../fixtures";

const LINE = "Line((9, 9), (20, 9))";

describe("set", () => {
  it.each([
    ["a shape", "Box()", { width: 9, height: 8, size: 2, solid: true, layer: 1 }],
    ["a circle", "Circle()", { radius: 9, size: 2, solid: true, layer: 1 }],
    ["words", 'Text("a")', { size: 2, bold: true, italic: true, underline: true, layer: 1 }],
    ["code", 'Code("a")', { size: 2, layer: 1 }],
    ["an icon", 'Icon("rocket")', { size: 2, layer: 1 }],
    ["a line", LINE, { bend: -3, dashed: true, layer: 1 }],
    ["each of a list", "[Box(), Star()]", { width: 9, solid: true }],
    ["each of a group", `Group(Box(), ${LINE})`, { layer: 1 }],
    ["a chart and its parts", "Bars([1, 2])", { layer: 1 }],
    ["a table and its cells", "Table([[1, 2]])", { layer: 1 }],
  ])("changes %s, and can be followed by another method", (_, made, settings) => {
    const written = Object.entries(settings)
      .map(([name, value]) => `${name}=${value === true ? "True" : value}`)
      .join(", ");
    const { objects } = run(`${made}.set(${written}).fade_in()\n`);
    for (const { shape } of objects) expect(shape).toMatchObject(settings);
  });
});
