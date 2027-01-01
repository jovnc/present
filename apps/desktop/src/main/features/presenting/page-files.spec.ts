import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { PageIssueCode } from "@shared/features/presenting/constants";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { resolvePage } from "./page-files";

let root = "";
let folder = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "pages-"));
  folder = join(root, "talk");
  await mkdir(join(folder, "parts.html"), { recursive: true });
  await writeFile(join(folder, "report.html"), "");
  await writeFile(join(folder, "..notes.html"), "");
  await writeFile(join(root, "secret.html"), "");
  await symlink(join(root, "secret.html"), join(folder, "link.html"));
  await symlink(folder, join(root, "shortcut"));
});
afterAll(() => rm(root, { recursive: true }));

describe("resolvePage", () => {
  it.each(["report.html", "./report.html", "..notes.html"])("finds %s beside the file", (page) =>
    expect(resolvePage(page, folder)).resolves.toEqual({
      url: pathToFileURL(join(folder, page)).href,
    }),
  );

  it("finds a page when the folder is a link", () =>
    expect(resolvePage("report.html", join(root, "shortcut"))).resolves.toHaveProperty("url"));

  it.each([
    ["missing.html", PageIssueCode.PageMissing],
    ["parts.html", PageIssueCode.PageNotFile],
    ["../secret.html", PageIssueCode.PageOutsideFolder],
    ["link.html", PageIssueCode.PageOutsideFolder],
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
