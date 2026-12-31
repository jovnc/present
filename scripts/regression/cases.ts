export const OPERATIONS = [
  "move",
  "resize",
  "delete",
  "duplicate",
  "recolor",
  "retime",
  "drop-row",
] as const;
export type Operation = (typeof OPERATIONS)[number];
export type Trial = { source: string; operation: Operation; pick: number; amount: number };

const SHAPES = [
  "Box",
  "Pill",
  "Circle",
  "Ellipse",
  "Triangle",
  "Diamond",
  "Hexagon",
  "Star",
  "Chevron",
  "Cylinder",
  "Cloud",
  "Bubble",
  "Page",
  "Text",
  "Code",
];

function random(seed: number) {
  let state = seed;
  return (limit: number) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * limit);
  };
}

export function generated(seed: number, index: number): Trial {
  const state = seed ^ Math.imul(index, 2654435761);
  const next = random(state);
  const style = random(~state);
  const operation = index === 0 ? "drop-row" : OPERATIONS[next(OPERATIONS.length)]!;
  const lines: string[] = [];
  if (operation === "drop-row" || next(4) === 0) {
    const chart = index === 0 ? "Plot" : ["Plot", "Bars", "Pie"][next(3)];
    const labels = '["Mon", "Tue", "Wed"]';
    const shared = index === 0 || next(2) === 0;
    if (shared) lines.push(`days = ${labels}`);
    lines.push(
      `${chart}([${1 + next(9)}, ${1 + next(9)}, ${1 + next(9)}], labels=${shared ? "days" : labels})`,
    );
    if (shared) lines.push("Text(days[-1])", "Box(at=(len(days) * 10, 20))");
  }
  const count = 2 + next(5);
  for (let i = 0; i < count; i++) {
    const position = `at=(${10 + next(81)}, ${8 + next(40)})`;
    const shape = SHAPES[next(SHAPES.length)];
    const flag = shape === "Text" ? "bold" : "solid";
    const option = shape !== "Code" && style(2) ? `, ${flag}=True` : "";
    const comment = style(4) === 0 ? `  # Item ${i}` : "";
    lines.push(`a${i} = ${shape}("Item ${next(100)}", ${position}${option})${comment}`);
  }
  if (next(2))
    lines.push(`${next(2) ? "Arrow" : "Line"}(at=a0, to=a1${style(2) ? ", dashed=True" : ""})`);
  if (next(4) === 0) lines.push(`Table([["A", "B"], ["${next(20)}", "${next(20)}"]])`);
  if (next(4) === 0) lines.push('Icon("rocket", at=(25, 10))');
  if (next(4) === 0) lines.push("for i in range(3):", "    Text(str(i), at=(20 + i * 10, 40))");
  lines.push("a0.fade_in()", "step()", "a1.pulse(RED)");
  if (next(2)) lines.push(`wait(${1 + next(4)})`, "step()", "a0.fade_out()");
  return { source: lines.join("\n"), operation, pick: next(1000), amount: 1 + next(6) };
}
