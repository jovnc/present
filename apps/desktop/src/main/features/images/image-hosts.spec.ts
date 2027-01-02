import { describe, expect, it } from "vitest";

import { hostImages, imageAt } from "./image-hosts";

const figure = { path: null, images: new Map([["a #1?.svg", Buffer.from("<svg/>")]]) };
const PATH = "a%20%231%3F.svg";

function windowWith() {
  const closing: (() => void)[] = [];
  const window = { on: (_: "closed", act: () => void) => closing.push(act) };
  return {
    address: hostImages(window, () => figure),
    close: () => closing.forEach((act) => act()),
  };
}

describe("hostImages", () => {
  it("keeps the presenting window's address working when the editor closes", async () => {
    const [editor, presenting] = [windowWith(), windowWith()];
    expect(await (await imageAt(`${editor.address}${PATH}?v=4`)).text()).toBe("<svg/>");
    editor.close();
    expect((await imageAt(editor.address + PATH)).status).toBe(404);
    expect(await (await imageAt(presenting.address + PATH)).text()).toBe("<svg/>");
  });

  it.each(["../", "%2e%2e/", "%2F", "https%3A%2F%2F", "%ZZ"])("refuses %s", async (prefix) => {
    expect((await imageAt(windowWith().address + prefix + PATH)).status).toBe(404);
  });
});
