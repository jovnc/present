import { between, type Curve } from "@present/figure";

import { STROKE } from "./pen";

const HEAD_LENGTH = 2;
const HEAD_WIDTH = 1.8;

type StrokeProps = { line: Curve; drawn: number; hasHead: boolean; isDashed: boolean };

export function Stroke({ line, drawn, hasHead, isDashed }: StrokeProps) {
  const {
    ends: [start, end],
    pull,
  } = line;
  const [from, to] = [between(start, pull, drawn), between(pull, end, drawn)];
  const speed = Math.max(1, Math.hypot(to.x - from.x, to.y - from.y) * 2);
  const along = (amount: number) =>
    between(between(start, pull, amount), between(pull, end, amount), amount);
  const tip = along(drawn);
  const head = hasHead ? Math.min(HEAD_LENGTH, speed * drawn) : 0;
  const before = along(Math.max(0, drawn - head / speed));
  const neck = Math.max(0, drawn - head / 2 / speed);
  const bendAt = between(start, pull, neck);
  const stop = along(neck);
  const angle = (Math.atan2(tip.y - before.y, tip.x - before.x) * 180) / Math.PI;
  return (
    <>
      <path
        d={`M ${start.x} ${start.y} Q ${bendAt.x} ${bendAt.y} ${stop.x} ${stop.y}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeDasharray={isDashed ? "1.2 0.9" : undefined}
      />
      {hasHead && (
        <path
          transform={`translate(${tip.x} ${tip.y}) rotate(${angle})`}
          d={`M 0 0 l ${-head} ${-HEAD_WIDTH / 2} v ${HEAD_WIDTH} z`}
          fill="currentColor"
        />
      )}
    </>
  );
}
