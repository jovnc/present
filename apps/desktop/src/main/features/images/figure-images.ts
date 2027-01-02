import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, parse, relative } from "node:path";

import { ImageIssueCode, MAX_IMAGE_BYTES } from "@shared/features/authoring/constants";
import type { AddedImage } from "@shared/features/authoring/ipc";
import { PageIssueCode } from "@shared/features/presenting/constants";

import { findInside, leavesFolder, pageNameOf } from "../presenting/page-files";

export type FigureImages = { path: string | null; images: Map<string, Buffer> };

const types = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
};

function extension(bytes: Buffer): keyof typeof types | null {
  if (bytes.toString("hex", 0, 8) === "89504e470d0a1a0a") return "png";
  if (bytes.toString("hex", 0, 3) === "ffd8ff") return "jpg";
  if (/^GIF8[79]a/.test(bytes.toString("latin1", 0, 6))) return "gif";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP")
    return "webp";
  const start = bytes.toString("utf8", 0, 8192).replaceAll(/<!--.*?-->/gs, "");
  if (/^\s*(?:<\?xml[^>]*>\s*)?(?:<!DOCTYPE svg[^>]*>\s*)?<svg[\s/>]/.test(start)) return "svg";
  return null;
}

function validName(name: string) {
  return (
    !/[\\:\0]/.test(name) && name.split("/").every((part) => part && part !== ".." && part !== ".")
  );
}

async function readBytes(path: string): Promise<Buffer | ImageIssueCode> {
  try {
    const info = await stat(path);
    if (!info.isFile()) return ImageIssueCode.Unreadable;
    if (info.size > MAX_IMAGE_BYTES) return ImageIssueCode.TooLarge;
    const bytes = await readFile(path);
    return bytes.length > MAX_IMAGE_BYTES ? ImageIssueCode.TooLarge : bytes;
  } catch {
    return ImageIssueCode.Unreadable;
  }
}

async function diskImage({ path }: FigureImages, name: string) {
  if (!path) return null;
  const found = await findInside(dirname(path), name).catch(() => null);
  if (found && "issue" in found && found.issue === PageIssueCode.PageMissing) return null;
  return found;
}

async function bytesOf(figure: FigureImages, name: string) {
  if (!validName(name)) return ImageIssueCode.Unreadable;
  const disk = await diskImage(figure, name);
  if (!disk) return figure.images.get(name) ?? null;
  return "issue" in disk ? ImageIssueCode.Unreadable : readBytes(disk.file);
}

export async function imageVersions(figure: FigureImages, names: readonly string[]) {
  const entries = await Promise.all(
    names.map(async (name): Promise<[string, number]> => {
      if (!validName(name)) return [name, 0];
      const disk = await diskImage(figure, name);
      if (!disk) return [name, figure.images.has(name) ? 1 : 0];
      return [name, "issue" in disk ? 0 : disk.mtimeMs];
    }),
  );
  return Object.fromEntries(entries);
}

async function picture(figure: FigureImages, name: string) {
  const bytes = await bytesOf(figure, name);
  if (!Buffer.isBuffer(bytes) || bytes.length > MAX_IMAGE_BYTES) return null;
  const ext = extension(bytes);
  return ext && { bytes, ext };
}

export async function imageResponse(figure: FigureImages, name: string): Promise<Response> {
  const found = await picture(figure, name);
  if (!found) return new Response(null, { status: 404 });
  const { bytes, ext } = found;
  const headers = new Headers({ "Content-Type": types[ext], "X-Content-Type-Options": "nosniff" });
  if (ext === "svg")
    headers.set(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
    );
  return new Response(new Uint8Array(bytes), { headers });
}

export async function chooseImage(figure: FigureImages, path: string): Promise<AddedImage> {
  const bytes = await readBytes(path);
  return Buffer.isBuffer(bytes) ? addImage(figure, basename(path), bytes, path) : { issue: bytes };
}

export async function addImage(
  figure: FigureImages,
  name: string,
  bytes: Buffer,
  path: string,
): Promise<AddedImage> {
  if (bytes.length > MAX_IMAGE_BYTES) return { issue: ImageIssueCode.TooLarge };
  const ext = extension(bytes);
  if (!ext) return { issue: ImageIssueCode.NotPicture };
  if (figure.path && path) {
    const { page, issue } = await pageNameOf(path, dirname(figure.path));
    if (!issue && validName(page)) return { name: page };
  }
  return holdHashed(figure, name || "pasted", bytes, ext);
}

async function holdHashed(
  figure: FigureImages,
  name: string,
  bytes: Buffer,
  ext: keyof typeof types,
): Promise<AddedImage> {
  const hash = createHash("sha256").update(bytes).digest("hex");
  const short = hash.slice(0, 8);
  const base = parse(name).name;
  const plain = base.endsWith("-" + short) ? base.slice(0, -short.length - 1) : base;
  const stem =
    plain
      .replace(/[^\p{L}\p{N}_-]+/gu, "-")
      .slice(0, 60)
      .replace(/^-+|-+$/g, "") || "image";
  for (const suffix of [short, hash]) {
    const candidate = `images/${stem}-${suffix}.${ext}`;
    if (await hold(figure, candidate, bytes)) return { name: candidate };
  }
  return { issue: ImageIssueCode.Unreadable };
}

async function hold(figure: FigureImages, name: string, bytes: Buffer) {
  const existing = await bytesOf(figure, name);
  if (existing !== null) return Buffer.isBuffer(existing) && bytes.equals(existing);
  const held = figure.images.get(name);
  if (held) return bytes.equals(held);
  figure.images.set(name, bytes);
  return true;
}

export async function bringImages(source: FigureImages | null, target: FigureImages, text: string) {
  if (!source || source.images === target.images) return text;
  const replacements = new Map<string, string>();
  const quoted = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g;
  for (const literal of new Set(text.match(quoted))) {
    const name = literal.slice(1, -1).replace(/\\(["'])/g, "$1");
    const found = await picture(source, name);
    if (!found || (await hold(target, name, found.bytes))) continue;
    const added = await holdHashed(target, name, found.bytes, found.ext);
    if ("name" in added) replacements.set(literal, literal[0] + added.name + literal[0]);
  }
  return text.replace(quoted, (literal) => replacements.get(literal) ?? literal);
}

async function imageFolder(home: string, name: string) {
  if (!validName(name)) throw new Error("Invalid image name");
  let parent = home;
  for (const part of name.split("/").slice(0, -1)) {
    const folder = join(parent, part);
    await mkdir(folder).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "EEXIST") throw error;
    });
    parent = await realpath(folder);
    if (leavesFolder(relative(home, parent))) throw new Error("Image folder outside figure");
  }
  return parent;
}

export async function writeImages(path: string, text: string, images: ReadonlyMap<string, Buffer>) {
  if (!images.size) return;
  const home = await realpath(dirname(path));
  const code = text.replace(/\\(["'])/g, "$1");
  for (const [name, bytes] of images) {
    if (!code.includes(name)) continue;
    const parent = await imageFolder(home, name);
    const target = join(parent, basename(name));
    if (target === join(home, basename(path))) throw new Error("Image would replace figure");
    const found = await findInside(home, target);
    if (!("issue" in found)) {
      const existing = await readBytes(found.file);
      if (Buffer.isBuffer(existing) && existing.equals(bytes)) continue;
      throw new Error("Image already exists");
    }
    const temp = join(parent, `.${randomUUID()}.tmp`);
    try {
      await writeFile(temp, bytes);
      await rename(temp, target);
    } catch (error) {
      await rm(temp, { force: true });
      throw error;
    }
  }
}
