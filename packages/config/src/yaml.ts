import { type Document, isMap, isNode, isScalar, LineCounter, parseDocument, visit } from "yaml";

export type Path = (string | number)[];

export type LineAt = (path: Path, key?: string) => number | null;

export type ReadYaml =
  | { ok: true; data: unknown; lineAt: LineAt }
  | { ok: false; lines: (number | null)[] };

/**
 * readYaml reads YAML and returns parsed data + line number at which the error occurred
 */
export function readYaml(text: string): ReadYaml {
  const lines = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lines });
  const syntaxLines = [
    ...doc.errors.map((error) => error.linePos?.[0].line ?? null),
    ...unresolvedAliasLines(doc, lines),
  ];
  if (syntaxLines.length > 0) return { ok: false, lines: syntaxLines };

  try {
    return {
      ok: true,
      data: doc.toJS(),
      lineAt: (path, key) => findLine(doc, lines, path, key),
    };
  } catch {
    return { ok: false, lines: [null] };
  }
}

function unresolvedAliasLines(doc: Document, lines: LineCounter): (number | null)[] {
  const anchors = new Set<string>();
  const found: (number | null)[] = [];
  visit(doc, {
    Node(_, node) {
      if (node.anchor) anchors.add(node.anchor);
    },
    Alias(_, alias) {
      if (!anchors.has(alias.source)) {
        found.push(alias.range ? lines.linePos(alias.range[0]).line : null);
      }
    },
  });
  return found;
}

function findLine(doc: Document, lines: LineCounter, path: Path, key?: string): number | null {
  const node = path.length === 0 ? doc.contents : doc.getIn(path, true);
  if (node === undefined) return findLine(doc, lines, path.slice(0, -1));
  const target =
    key !== undefined && isMap(node)
      ? node.items.find((pair) => isScalar(pair.key) && pair.key.value === key)?.key
      : node;
  return isNode(target) && target.range ? lines.linePos(target.range[0]).line : null;
}
