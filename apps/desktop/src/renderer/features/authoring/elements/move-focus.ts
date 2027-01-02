import type { KeyboardEvent } from "react";

const ACROSS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
const DOWN: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };

export function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const { key, currentTarget, target } = event;
  if (!(target instanceof HTMLElement)) return;
  const tiles = [...currentTarget.querySelectorAll<HTMLElement>("input, button:enabled")];
  const across = target instanceof HTMLInputElement ? undefined : ACROSS[key];
  const down = DOWN[key];
  const next = across
    ? tiles[tiles.indexOf(target) + across]
    : down && nearestRow(tiles, target, down);
  if (!next) return;
  event.preventDefault();
  next.focus();
}

function nearestRow(tiles: HTMLElement[], from: HTMLElement, down: number) {
  const start = centreOf(from);
  const distances = tiles.map((tile) => {
    const { x, y } = centreOf(tile);
    return { tile, rows: (y - start.y) * down, across: Math.abs(x - start.x) };
  });
  const [nearest] = distances
    .filter(({ rows }) => rows > 1)
    .toSorted((one, other) => one.rows - other.rows || one.across - other.across);
  return nearest?.tile;
}

function centreOf(tile: HTMLElement) {
  const { left, top, width, height } = tile.getBoundingClientRect();
  return { x: left + width / 2, y: Math.round(top + height / 2) };
}
