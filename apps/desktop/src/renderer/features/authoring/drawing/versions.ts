import type { Drawn } from "@present/figure";

export function versionsOf({ look, blends: { text } }: Drawn) {
  if (!text) return [{ words: look.text, opacity: 1 }];
  return [
    { words: text.from, opacity: Math.max(0, 1 - text.amount * 2) },
    { words: text.to, opacity: Math.max(0, text.amount * 2 - 1) },
  ];
}
