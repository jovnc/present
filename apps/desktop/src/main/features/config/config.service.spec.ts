import { ConfigErrorCode } from "@present/config";
import { PageIssueCode } from "@shared/features/presenting/constants";
import { describe, expect, it } from "vitest";

import { describeIssue } from "./config.service";

describe("describeIssue", () => {
  it("words an issue with its line and params", () => {
    expect(
      describeIssue({
        code: ConfigErrorCode.UnknownStepKey,
        step: 2,
        key: "spotlight",
        allowed: ["page"],
        line: 4,
      }),
    ).toBe('Line 4: Step 2 has an unknown key "spotlight"; it can have "page".');
  });

  it("words an issue with no line on its own", () => {
    expect(
      describeIssue({ code: PageIssueCode.PageMissing, step: 1, page: "a.html", line: null }),
    ).toBe("Step 1's page \"a.html\" isn't next to the presentation.");
  });
});
