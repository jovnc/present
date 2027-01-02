import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PageIssueCode } from "@shared/features/presenting/constants";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { fileAt, pageNameOf, resolvePage } from "./page-files";

let root = "";
let folder = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "pages-"));
  folder = join(root, "talk");
  await mkdir(join(folder, "parts.html"), { recursive: true });
  await mkdir(join(folder, "parts"));
  await writeFile(join(folder, "parts/look.css"), "");
  await writeFile(join(folder, "parts/latest.html"), "");
  await symlink(join(folder, "parts/latest.html"), join(folder, "latest.html"));
  await writeFile(join(folder, "my report #1?.html"), "");
  await writeFile(join(folder, "report.html"), "");
  await writeFile(join(folder, "..notes.html"), "");
  await writeFile(join(root, "secret.html"), "");
  await symlink(join(root, "secret.html"), join(folder, "link.html"));
  await symlink(folder, join(root, "shortcut"));
});
afterAll(() => rm(root, { recursive: true }));

describe("resolvePage", () => {
  it("finds a page when the folder is a link", () =>
    expect(resolvePage("report.html", join(root, "shortcut"))).resolves.toHaveProperty("url"));

  it.each([
    ["missing.html", PageIssueCode.PageMissing],
    ["parts.html", PageIssueCode.PageNotFile],
    ["../secret.html", PageIssueCode.PageOutsideFolder],
    ["link.html", PageIssueCode.PageOutsideFolder],
    ["../shortcut/report.html", PageIssueCode.PageOutsideFolder],
    ["https://", PageIssueCode.PageNotUrl],
    ["http://example.com", PageIssueCode.PageNotUrl],
    ["file:///etc/hosts", PageIssueCode.PageNotUrl],
  ])("refuses %s", (page, issue) => expect(resolvePage(page, folder)).resolves.toEqual({ issue }));

  it.each([
    ["https://example.com/a b", { url: "https://example.com/a%20b" }],
    ["report.html", { issue: PageIssueCode.FigureNotSaved }],
  ])("before the figure is saved, answers %s with %o", (page, expected) =>
    expect(resolvePage(page, null)).resolves.toEqual(expected),
  );
});

describe("pageNameOf", () => {
  it.each([
    ["talk/report.html", "report.html"],
    ["talk/parts/latest.html", "parts/latest.html"],
    ["talk/latest.html", "latest.html"],
    ["shortcut/parts/latest.html", "parts/latest.html"],
  ])("names %s as the figure's code would", (path, page) =>
    expect(pageNameOf(join(root, path), folder)).resolves.toEqual({ page, issue: null }),
  );

  it.each([
    ["secret.html", PageIssueCode.PageOutsideFolder],
    ["talk/link.html", PageIssueCode.PageOutsideFolder],
    ["talk/parts.html", PageIssueCode.PageNotFile],
  ])("refuses %s", (path, issue) =>
    expect(pageNameOf(join(root, path), folder)).resolves.toHaveProperty("issue", issue),
  );
});

describe("fileAt", () => {
  it.each(["report.html", "./report.html", "..notes.html", "my report #1?.html", "parts/look.css"])(
    "finds %s, asked for by the address it resolves to",
    async (page) =>
      expect(await fileAt(await urlOf(page))).toBe(await realpath(join(folder, page))),
  );

  it.each([
    "missing.html",
    "parts",
    "link.html",
    "../secret.html",
    "..%2Fsecret.html",
    "parts/..%2F..%2Fsecret.html",
  ])("refuses a page that asks for %s", async (path) =>
    expect(await fileAt((await urlOf("report.html")).replace("report.html", path))).toBeNull(),
  );

  it("finds the files beside a linked page, not beside the page it links to", async () => {
    const { href } = new URL("report.html", await urlOf("latest.html"));
    expect(await fileAt(href)).toBe(await realpath(join(folder, "report.html")));
  });

  it("keeps two figures' folders apart", async () => {
    const urls = [await urlOf("report.html"), await urlOf("secret.html", root)];
    const files = [join(folder, "report.html"), join(root, "secret.html")];
    expect(await Promise.all(urls.map(fileAt))).toEqual(
      await Promise.all(files.map((file) => realpath(file))),
    );
  });
});

async function urlOf(page: string, home = folder): Promise<string> {
  const found = await resolvePage(page, home);
  if ("issue" in found) throw new Error(found.issue);
  return found.url;
}
