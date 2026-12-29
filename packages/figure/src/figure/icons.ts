import iconNodes from "lucide-static/icon-nodes.json" with { type: "json" };
import iconTags from "lucide-static/tags.json" with { type: "json" };

export type IconName = keyof typeof iconNodes;

export type IconNodes = readonly (readonly (string | object)[])[];

const NODES: Readonly<Record<string, IconNodes>> = iconNodes;
const TAGS: Readonly<Record<string, readonly string[]>> = iconTags;

export function isIcon(name: string): boolean {
  return Object.hasOwn(NODES, name);
}

export function iconNodesOf(name: string): IconNodes {
  return NODES[name] ?? [];
}

export function findIcons(query: string): string[] {
  const words = query
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (words.length === 0) return [];
  return Object.keys(NODES)
    .map((name) => ({ name, score: scoreOf(name, words) }))
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score || a.name.length - b.name.length)
    .map(({ name }) => name);
}

function scoreOf(name: string, words: string[]): number {
  const parts = name.split("-");
  const tags = TAGS[name] ?? [];
  const scores = words.map((word) => {
    if (name === word) return 6;
    if (parts.includes(word)) return 5;
    if (parts.some((part) => part.startsWith(word))) return 4;
    if (tags.includes(word)) return 3;
    return tags.some((tag) => tag.startsWith(word)) ? 2 : 0;
  });
  return scores.includes(0) ? 0 : scores.reduce((sum: number, score) => sum + score, 0);
}
