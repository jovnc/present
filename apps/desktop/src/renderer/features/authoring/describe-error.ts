import { type FigureError, FigureErrorCode } from "@present/figure";
import { locale } from "@shared/i18n/messages";
import type { useTranslations } from "use-intl";

const list = new Intl.ListFormat(locale, { type: "disjunction" });

export function describeError(
  t: ReturnType<typeof useTranslations<never>>,
  error: FigureError,
): string {
  if (error.code === FigureErrorCode.ArgumentUnknown) {
    const { code, call, name, allowed } = error;
    const settings = { allowed: list.format(allowed), count: allowed.length };
    return t(`Figure.errors.${code}`, { call, name, ...settings });
  }
  const { code, from: _from, to: _to, ...details } = error;
  return t(`Figure.errors.${code}`, {
    ...details,
    ...("kind" in details && { kind: t(`Figure.kinds.${details.kind}`) }),
    ...("left" in details && { left: t(`Figure.kinds.${details.left}`) }),
    ...("right" in details && { right: t(`Figure.kinds.${details.right}`) }),
    ...("needs" in details && { needs: t(`Figure.needs.${details.needs}`) }),
  });
}

export function lineAt(text: string, position: number): number {
  return text.slice(0, position).split("\n").length;
}
