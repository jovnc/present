import { iconNodesOf } from "@present/figure";
import { createElement } from "react";

import { penAt } from "./pen";

type IconMarksProps = { name: string; drawn?: number };

export function IconMarks({ name, drawn = 1 }: IconMarksProps) {
  return iconNodesOf(name).map(([tag, attributes], index) =>
    typeof tag === "string"
      ? createElement(tag, { key: index, ...Object(attributes), ...penAt(drawn) })
      : null,
  );
}
