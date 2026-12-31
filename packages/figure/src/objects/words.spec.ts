import { expect, it } from "vitest";

import { measure, run } from "../fixtures";
import { fitWords } from "./words";

it.each([
  ["keeps short words on one row", "Web", ["Web"], 4],
  ["puts wide words on more rows", "Web server", ["Web", "server"], 4],
  ["shrinks what still doesn't fit", "Web server farms", ["Web server", "farms"], 2.94],
])("%s", (_, text, rows, size) => {
  const [box] = run("Box(width=16, height=12)").objects;
  const fitted = box && fitWords(box.shape, text, measure);
  expect(fitted?.rows).toEqual(rows);
  expect(fitted?.size).toBeCloseTo(size);
});
