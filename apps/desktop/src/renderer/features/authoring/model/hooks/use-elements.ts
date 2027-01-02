import { type MakeableKind, type NewObject, ObjectKind } from "@present/figure";
import { useCallback } from "react";
import { useTranslations } from "use-intl";

import type { ElementName } from "../appearance";
import { ICON_BEFORE } from "../common-icons";

export function useElements() {
  const t = useTranslations("Authoring");
  return useCallback(
    (name: ElementName | ObjectKind.Icon): NewObject => {
      if (name === "Title") {
        const settings = { size: 6, bold: true };
        const contents = t("elements.names.Title");
        return { kind: ObjectKind.Text, contents, name: "title", start: { x: 50, y: 7 }, settings };
      }
      const contents: Partial<Record<MakeableKind, NewObject["contents"]>> = {
        [ObjectKind.Text]: t("newText"),
        [ObjectKind.Icon]: ICON_BEFORE,
        [ObjectKind.Code]: t("newCode"),
        [ObjectKind.Bars]: [5, 3, 8, 4],
        [ObjectKind.Pie]: [3, 2, 1],
        [ObjectKind.Plot]: [2, 5, 3, 6],
        [ObjectKind.Table]: [
          [t("newTable.name"), t("newTable.score")],
          [t("newTable.first"), 9],
          [t("newTable.second"), 7],
        ],
      };
      return { kind: name, contents: contents[name] };
    },
    [t],
  );
}
