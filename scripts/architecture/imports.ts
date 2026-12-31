import { join, relative, sep } from "node:path";

import {
  isCallExpression,
  isExportDeclaration,
  isImportDeclaration,
  isStringLiteralLikeNode,
  type Node,
  SyntaxKind,
} from "typescript/ast";
import { API } from "typescript/sync";

export type Import = { from: string; to: string; isTypeOnly: boolean };

export function packageOf(path: string) {
  return path.split("/").slice(0, 2).join("/");
}

export function readImports(root: string, paths: string[]): Import[] {
  const known = new Set(paths);
  const configOf = (path: string) => join(root, packageOf(path), "tsconfig.json");
  const api = new API({ cwd: root });
  try {
    const snapshot = api.createSnapshot({ openProjects: [...new Set(paths.map(configOf))] });
    return paths.flatMap((from) => {
      const program = snapshot.getConfiguredProject(configOf(from))?.program;
      const source = program?.getSourceFile(join(root, from));
      if (!program || !source) throw new Error(`${from} isn't covered by its package's tsconfig.`);
      const found = new Map<string, Import>();
      for (const specifier of source.imports) {
        if (!isStringLiteralLikeNode(specifier)) continue;
        const target = program.getResolvedModuleFromModuleSpecifier(specifier, source.fileName);
        const to = target ? relative(root, target.resolvedFileName).replaceAll(sep, "/") : "";
        if (!known.has(to) || found.get(to)?.isTypeOnly === false) continue;
        found.set(to, { from, to, isTypeOnly: isErased(specifier.parent) });
      }
      return [...found.values()];
    });
  } finally {
    api.close();
  }
}

function isErased(parent: Node) {
  if (isImportDeclaration(parent)) {
    return parent.importClause?.phaseModifier === SyntaxKind.TypeKeyword;
  }
  return isExportDeclaration(parent) ? parent.isTypeOnly : !isCallExpression(parent);
}

export function findCycles(imports: Pick<Import, "from" | "to">[]): string[][] {
  const targets = Map.groupBy(imports, ({ from }) => from);
  const reachable = new Map<string, Set<string>>();
  for (const path of targets.keys()) {
    const found = new Set<string>();
    const queue = [path];
    for (const next of queue) {
      for (const { to } of targets.get(next) ?? []) {
        if (!found.has(to)) queue.push(to);
        found.add(to);
      }
    }
    reachable.set(path, found);
  }
  const groups = new Map<string, string[]>();
  for (const [path, found] of reachable) {
    if (!found.has(path)) continue;
    const group = [...found].filter((other) => reachable.get(other)?.has(path)).toSorted();
    groups.set(group.join("\n"), group);
  }
  return [...groups.values()];
}
