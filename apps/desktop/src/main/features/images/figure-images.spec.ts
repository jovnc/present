import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  readlink,
  rm,
  stat,
  symlink,
  truncate,
  unlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ObjectKind, runFigure } from "@present/figure";
import { ImageIssueCode } from "@shared/features/authoring/constants";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { writeFigure } from "../authoring/figure.service";
import {
  addImage,
  bringImages,
  chooseImage,
  type SavedImages,
  imageResponse,
  imageVersions,
} from "./figure-images";

const svg = Buffer.from("<svg/>");
const gif = Buffer.from("GIF89a");
const short = "images/flow-d4dc5666.svg";
const full = "images/flow-d4dc56669143034f31aa309635d4113d9ad76a02b1739da22c965ed2049be9e6.svg";
const limit = 20 * 1024 * 1024;

let root = "";
let folder = "";
let path = "";
let figure: SavedImages;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "pictures-"));
  folder = join(root, "talk");
  path = join(folder, "talk.figure");
  await mkdir(folder);
  figure = { path, images: new Map(), savedImages: new Set() };
});
afterEach(() => rm(root, { recursive: true }));

describe("adding pictures", () => {
  it.each([
    [" Flow  chart!.jpg", "images/Flow-chart-d4dc5666.svg"],
    ["flow.png", short],
    ["a".repeat(59) + "𠮷𠮷.png", `images/${"a".repeat(59)}𠮷-d4dc5666.svg`],
    ["", "images/pasted-d4dc5666.svg"],
  ])("names %j from the supplied bytes without writing anything", async (name, expected) => {
    figure.path = null;
    const file = join(root, "outside.png");
    await writeFile(file, gif);
    expect(await addImage(figure, name, svg, name ? file : "")).toEqual({ name: expected });
    expect(await (await imageResponse(figure, expected)).text()).toBe("<svg/>");
    expect(await readdir(folder)).toEqual([]);
  });

  it("uses a file already in the figure folder where it is", async () => {
    await mkdir(join(folder, "diagrams"));
    const file = join(folder, "diagrams/my flow.png");
    await writeFile(file, svg);
    expect(await chooseImage(figure, file)).toEqual({ name: "diagrams/my flow.png" });
    await unlink(file);
    expect(await imageVersions(figure, ["diagrams/my flow.png"])).toEqual({
      "diagrams/my flow.png": 0,
    });
  });

  it.each([
    ["same content", svg, short],
    ["other content", gif, full],
    ["not a picture", Buffer.from("notes"), full],
  ])("handles a short name taken by %s", async (_, bytes, name) => {
    await mkdir(join(folder, "images"));
    await writeFile(join(folder, short), bytes);
    const chosen = join(root, "flow.svg");
    await writeFile(chosen, svg);
    expect(await chooseImage(figure, chosen)).toEqual({ name });
    await writeFigure(path, name, figure);
    expect(await readFile(join(folder, short))).toEqual(bytes);
    expect(await readFile(join(folder, name))).toEqual(svg);
  });

  it("finds another name when both of its names are taken", async () => {
    figure.images.set(short, gif).set(full, gif);
    const added = await addImage(figure, "flow", svg, "");
    expect("name" in added && figure.images.get(added.name)).toEqual(svg);
  });

  it("refuses a missing file and a file with a misleading extension", async () => {
    const file = join(root, "bad.png");
    expect(await chooseImage(figure, file)).toEqual({ issue: ImageIssueCode.Unreadable });
    await writeFile(file, "<html><svg/></html>");
    expect(await chooseImage(figure, file)).toEqual({ issue: ImageIssueCode.NotPicture });
  });

  it("limits chosen, dropped and served pictures to 20 MB", async () => {
    const file = join(folder, "large.gif");
    await writeFile(file, gif);
    await truncate(file, limit);
    expect(await chooseImage(figure, file)).toEqual({ name: "large.gif" });
    await truncate(file, limit + 1);
    const tooLarge = { issue: ImageIssueCode.TooLarge };
    expect(await chooseImage(figure, file)).toEqual(tooLarge);
    expect(await addImage(figure, "large.gif", Buffer.alloc(limit + 1), "")).toEqual(tooLarge);
    expect((await imageResponse(figure, "large.gif")).status).toBe(404);
  });
});

describe("serving pictures", () => {
  it.each([
    [Buffer.from("89504e470d0a1a0a", "hex"), "image/png"],
    [Buffer.from("ffd8ffe0", "hex"), "image/jpeg"],
    [Buffer.from("RIFF1234WEBP"), "image/webp"],
    [gif, "image/gif"],
    [Buffer.from('\uFEFF<?xml version="1.0"?>\n<!-- generated --><svg/>'), "image/svg+xml"],
    [Buffer.from('<?xml-stylesheet href="a.css"?><svg:svg xmlns:svg="s"/>'), "image/svg+xml"],
    [Buffer.from('<!DOCTYPE svg PUBLIC "a" "b" [<!ENTITY n "s">]>\n<svg/>'), "image/svg+xml"],
  ])("serves %s as %s regardless of the extension", async (bytes, mime) => {
    await writeFile(join(folder, "file.bin"), bytes);
    const response = await imageResponse(figure, "file.bin");
    expect(response.headers.get("content-type")).toBe(mime);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBe(
      mime === "image/svg+xml"
        ? "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox"
        : null,
    );
    expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
  });

  it.each([
    "../outside",
    "nested/../ok",
    "/ok",
    "C:/ok",
    "https://site/ok",
    "file:///ok",
    "link",
    "bad.png",
  ])("refuses %s", async (name) => {
    await writeFile(join(root, "outside"), svg);
    await writeFile(join(folder, "ok"), svg);
    await symlink(join(root, "outside"), join(folder, "link"));
    await writeFile(join(folder, "bad.png"), "<html><svg/></html>");
    expect((await imageResponse(figure, name)).status).toBe(404);
  });

  it("prefers changed files and falls back to held bytes after removal", async () => {
    const file = join(folder, "flow");
    figure.images.set("flow", svg);
    await writeFile(file, gif);
    expect(await imageVersions(figure, ["flow", "missing"])).toEqual({
      flow: (await stat(file)).mtimeMs,
      missing: 0,
    });
    expect(await (await imageResponse(figure, "flow")).text()).toBe("GIF89a");
    await unlink(file);
    expect(await imageVersions(figure, ["flow"])).toEqual({ flow: 1 });
    expect(await (await imageResponse(figure, "flow")).text()).toBe("<svg/>");
  });
});

describe("saving pictures", () => {
  it("saves only names in broken code and keeps held bytes for a later save", async () => {
    figure.images.set(short, svg).set("unused", gif);
    const text = `Image("${short}",`;
    await writeFigure(path, text, figure);
    expect(await readFile(path, "utf8")).toBe(text);
    expect(await readFile(join(folder, short))).toEqual(svg);
    expect((await readdir(folder)).toSorted()).toEqual(["images", "talk.figure"]);
    await writeFigure(path, 'Image("unused")', figure);
    expect(await readFile(join(folder, "unused"))).toEqual(gif);
    expect(await readdir(join(folder, "images"))).toEqual(["flow-d4dc5666.svg"]);
  });

  it("leaves the old text and first picture intact when the second clashes, then retries", async () => {
    figure.path = null;
    figure.images.set(short, svg).set("second", gif);
    await writeFile(path, "old");
    await writeFile(join(folder, "second"), svg);
    const text = `Image("${short}")\nImage("second")`;
    await expect(writeFigure(path, text, figure)).rejects.toThrow("second is another picture");
    expect(await readFile(join(folder, short))).toEqual(svg);
    expect(await readFile(join(folder, "second"))).toEqual(svg);
    expect(await readFile(path, "utf8")).toBe("old");
    await unlink(join(folder, "second"));
    await writeFile(join(folder, short), gif);
    await expect(writeFigure(path, text, figure)).rejects.toThrow("flow-d4dc5666.svg is another");
    await unlink(join(folder, short));
    await writeFigure(path, text, figure);
    expect(await readFile(join(folder, "second"))).toEqual(gif);
    expect(await readFile(path, "utf8")).toBe(text);
  });

  it("saves a picture the code names in parts, then keeps later edits to it", async () => {
    figure.images.set("flow", svg);
    await writeFigure(path, 'Image("fl" + "ow")', figure);
    await writeFile(join(folder, "flow"), gif);
    await writeFigure(path, 'Image("flow", width=9)', figure);
    expect(await readFile(path, "utf8")).toBe('Image("flow", width=9)');
    expect(await readFile(join(folder, "flow"))).toEqual(gif);
    await writeFile(join(root, "flow"), gif);
    const moved = writeFigure(join(root, "talk.figure"), 'Image("flow")', figure);
    await expect(moved).rejects.toThrow("another picture");
  });

  it("never replaces a link", async () => {
    await symlink(join(root, "missing"), join(folder, "flow"));
    figure.images.set("flow", svg);
    await expect(writeFigure(path, 'Image("flow")', figure)).rejects.toThrow("another picture");
    expect(await readlink(join(folder, "flow"))).toBe(join(root, "missing"));
  });

  it("refuses one of two figures saving different pictures under one name at once", async () => {
    const save = (name: string, bytes: Buffer) =>
      writeFigure(join(folder, name), 'Image("flow")', {
        path: join(folder, name),
        images: new Map([["flow", bytes]]),
        savedImages: new Set(),
      });
    const saved = await Promise.allSettled([save("one.figure", svg), save("two.figure", gif)]);
    expect(saved.filter(({ status }) => status === "rejected")).toHaveLength(1);
    const kept = saved[0]?.status === "fulfilled" ? svg : gif;
    expect(await readFile(join(folder, "flow"))).toEqual(kept);
  });

  it.each(["../file", "link/new/file", "link/file"])(
    "never writes outside through %s",
    async (name) => {
      await symlink(root, join(folder, "link"));
      figure.images.set(name, svg);
      await expect(writeFigure(path, name, figure)).rejects.toBeInstanceOf(Error);
      expect(await readdir(root)).toEqual(["talk"]);
      expect((await readdir(folder)).toSorted()).toEqual(["link"]);
    },
  );
});

function code(name: string) {
  return `Image("${name}")\nText("flow")\nImage("${name}")`;
}

function linked(name: string) {
  return `a = Image(${name})\nb = Box(at=(80, 20))\nArrow(a, b)`;
}

describe("bringImages", () => {
  it("uses the full hash when the copied short name already holds another picture", async () => {
    const source = { path: null, images: new Map([[short, svg]]) };
    figure.images.set(short, gif);
    expect(await bringImages(source, figure, code(short))).toBe(code(full));
    expect(await (await imageResponse(figure, full)).text()).toBe("<svg/>");
    expect(await (await imageResponse(figure, short)).text()).toBe("GIF89a");
  });

  it.each([
    ["missing", null, "flow", 1],
    ["identical", svg, "flow", 0],
    ["different", gif, short, 1],
  ])(
    "copies a picture into a figure where the file is %s",
    async (_, existing, expected, version) => {
      const source = { path: join(root, "source.figure"), images: new Map() };
      await writeFile(join(root, "flow"), svg);
      const file = join(folder, "flow");
      if (existing) await writeFile(file, existing);
      expect(await bringImages(source, figure, code("flow"))).toBe(code(expected));
      expect(await readFile(file).catch(() => null)).toEqual(existing);
      if (existing === svg) await unlink(file);
      expect(await imageVersions(figure, [expected])).toEqual({ [expected]: version });
    },
  );

  it("gives a picture its own name in a figure that has no folder yet", async () => {
    await writeFile(join(root, "flow"), svg);
    const source = { path: join(root, "source.figure"), images: new Map() };
    const unsaved = { path: null, images: new Map() };
    const brought = await bringImages(source, unsaved, linked('"fl" + "ow"'));
    expect(brought).toBe(linked(`"${short}"`));
    expect(unsaved.images.get(short)).toEqual(svg);
  });

  const apart = `Image("flow")\nImage("${short}")\nImage("${full}")`;
  const loop = `for name in ["flow", "${short}", "${full}"]:\n    Image(name)\n    Text(name)`;
  it.each([
    ["other bytes", apart, gif, null],
    ["the same bytes", apart, svg, null],
    ["the same bytes, and its own is taken", apart, svg, gif],
    ["other bytes, in one line", loop, gif, null],
    ["other bytes, in one line, and its own is taken", loop, gif, gif],
  ])("keeps a picture whose new name is shown with %s", async (_, text, other, taken) => {
    const images = new Map([["flow", svg]]).set(short, other).set(full, gif);
    const target = { path: taken && path, images: new Map<string, Buffer>() };
    if (taken) await writeFile(join(folder, "flow"), taken);
    const result = runFigure(await bringImages({ path: null, images }, target, text), () => 1);
    const looks = result.ok
      ? result.figure.objects.filter(({ shape }) => shape.kind === ObjectKind.Image)
      : [];
    const shown = looks.map(async ({ look }) => (await imageResponse(target, look.text)).text());
    expect(await Promise.all(shown)).toEqual(["<svg/>", other.toString(), "GIF89a"]);
  });

  it("brings held pictures from an unsaved source and leaves the rest", async () => {
    const source = { path: null, images: new Map([[short, svg]]).set("other", gif) };
    const text = `Image("${short}")\nImage("missing")\nText("other")`;
    expect(await bringImages(source, figure, text)).toBe(text);
    await writeFigure(path, text, figure);
    expect(await readFile(join(folder, short))).toEqual(svg);
    expect(await imageVersions(figure, ["missing", "other"])).toEqual({ missing: 0, other: 0 });
  });

  it("leaves the code alone with no source or the same figure", async () => {
    const text = 'Image("flow")';
    figure.images.set("flow", gif);
    await writeFile(join(folder, "flow"), svg);
    expect(await bringImages(null, figure, text)).toBe(text);
    expect(await bringImages(figure, figure, text)).toBe(text);
  });
});
