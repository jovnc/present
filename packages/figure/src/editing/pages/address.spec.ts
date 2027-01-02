import { describe, expect, it } from "vitest";

import { pageAddress } from "./address";

describe("reading a typed link or file name", () => {
  it.each([
    ["example.com/report", "https://example.com/report"],
    ["www.example.com", "https://www.example.com"],
    ["form.gov.sg?id=1", "https://form.gov.sg?id=1"],
    ["example.com:8080/a", "https://example.com:8080/a"],
    ["example.com/report.html", "https://example.com/report.html"],
    ["http://example.com", "https://example.com"],
    ["HTTP://example.com/A", "https://example.com/A"],
    [" https://example.com/a?b=http://c ", "https://example.com/a?b=http://c"],
    ["report.html", "report.html"],
    ["Report.HTM", "Report.HTM"],
    ["my report.v2.html", "my report.v2.html"],
    ["pages/report.html", "pages/report.html"],
    ["./report.html", "./report.html"],
    ["v1.2/report.html", "v1.2/report.html"],
    ["  ", ""],
  ])("reads %j as %j", (typed, address) => {
    expect(pageAddress(typed)).toBe(address);
  });
});
