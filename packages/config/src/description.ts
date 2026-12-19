import { isCollection, isMap, isScalar, type Node } from "yaml";

import { parseElementKey } from "./keys";

export function stepDescription(step: Node, listComment: string | null | undefined): string {
  const trailing =
    step.commentBefore && firstLineIsElement(step) ? null : trailingCommentNode(step);
  return [listComment, step.commentBefore, trailing?.comment]
    .flatMap((comment) => comment?.split("\n") ?? [])
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
}

function trailingCommentNode(step: Node): Node | null {
  if (!isMap(step) || step.flow) return step;
  const value = step.items[0]?.value;
  return isScalar(value) || (isCollection(value) && value.flow) ? value : null;
}

function firstLineIsElement(step: Node): boolean {
  if (!isMap(step) || step.flow) return false;
  const key = step.items[0]?.key;
  return isScalar(key) && parseElementKey(String(key.value)) !== null;
}
