import iconNodes from "lucide-static/icon-nodes.json" with { type: "json" };

export type IconNodes = readonly (readonly (string | object)[])[];

const NODES: Readonly<Record<string, IconNodes>> = iconNodes;

export function isIcon(name: string): boolean {
  return Object.hasOwn(NODES, name);
}

export function iconNodesOf(name: string): IconNodes {
  return NODES[name] ?? [];
}
