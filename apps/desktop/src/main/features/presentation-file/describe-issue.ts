import { locale } from "#shared/i18n/messages";

import { t } from "../../i18n";
import type { FileIssue } from "./presentation-file.service";

const allowedKeys = new Intl.ListFormat(locale, { type: "disjunction" });

export function describeIssue(issue: FileIssue): string {
  const { code, line, ...params } = issue;
  const message = t(
    `FileErrors.${code}`,
    "allowed" in params
      ? { ...params, allowed: allowedKeys.format(params.allowed.map((key) => `"${key}"`)) }
      : params,
  );
  return line === null ? message : t("FileErrors.line", { line, message });
}
