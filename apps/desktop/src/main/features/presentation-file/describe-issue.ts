import { locale } from "#shared/i18n/messages";

import { t } from "../../i18n";
import type { FileIssue } from "./presentation-file.service";

const allowedKeys = new Intl.ListFormat(locale, { type: "disjunction" });

export function describeIssue(issue: FileIssue): string {
  const message = t(`FileErrors.${issue.code}`, {
    ...("step" in issue && { step: issue.step }),
    ...("key" in issue && { key: issue.key }),
    ...("page" in issue && { page: issue.page }),
    ...("allowed" in issue && {
      allowed: allowedKeys.format(issue.allowed.map((key) => `"${key}"`)),
    }),
  });
  return issue.line === null ? message : t("FileErrors.line", { line: issue.line, message });
}
