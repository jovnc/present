import { expect, it } from "vitest";

import { fitImage } from "./images";

it.each([
  { picture: "a wide one", pixels: [1920, 1080], size: { width: 48, height: 27 } },
  { picture: "a tall one", pixels: [1000, 2000], size: { width: 15, height: 30 } },
  {
    picture: "a small one, never larger than it is",
    pixels: [72, 36],
    size: { width: 10, height: 5 },
  },
  {
    picture: "a hairline, which still has a height",
    pixels: [9000, 1],
    size: { width: 48, height: 0.01 },
  },
])("fits $picture on the slide", ({ pixels: [width = 0, height = 0], size }) => {
  expect(fitImage(width, height)).toEqual(size);
});
