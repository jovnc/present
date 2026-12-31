export type Size = { boxes: number; steps: number };

const COLORS = ["BLUE", "GREEN", "ORANGE", "RED"];
const BARS = [5, 3, 8, 1, 6, 2, 7, 4];
const COLUMNS = 8;

export function generateFigure({ boxes, steps }: Size): string {
  const rows = Math.ceil(boxes / COLUMNS);
  const height = Math.min(3, rounded(24 / rows));
  const spotOf = (box: number) => ({
    x: 5 + (box % COLUMNS) * 9,
    y: rounded(14 + (Math.floor(box / COLUMNS) * 30) / rows),
  });
  const boxLines = upTo(boxes).map((box) => {
    const { x, y } = spotOf(box);
    const look = `width=7, height=${height}, color=${COLORS[box % COLORS.length]}`;
    return `box_${box} = Box("Job ${box}", at=(${x}, ${y}), ${look})`;
  });
  const arrowLines = upTo(boxes - 1).map((box) => `Arrow(box_${box}, box_${box + 1}, color=GRAY)`);
  const stepLines = upTo(steps).flatMap((step) => {
    const moving = (step * 7) % boxes;
    const { x, y } = spotOf(moving);
    return [
      "",
      "step()",
      "with together:",
      `    box_${moving}.glide_to((${x + 1}, ${rounded(y + 0.5)}))`,
      `    box_${(moving + 1) % boxes}.recolor(${COLORS[step % COLORS.length]})`,
      `    marks[${step % boxes}].pulse(ORANGE)`,
      `    note.change_to("step ${step + 1}")`,
      `chart.swap(${step % BARS.length}, ${(step + 1) % BARS.length})`,
    ];
  });
  return [
    'title = Text("Jobs in the queue").to_edge(TOP)',
    'note = Text("ready", size=2.6).next_to(title, DOWN)',
    `chart = Bars([${BARS.join(", ")}], at=(86, 30), width=20)`,
    ...boxLines,
    ...arrowLines,
    `marks = [Circle(at=(5 + i * ${rounded(90 / boxes)}, 52), radius=0.4) for i in range(${boxes})]`,
    "",
    "title.fade_in()",
    "with together:",
    "    chart.grow()",
    ...upTo(boxes).map((box) => `    box_${box}.fade_in()`),
    ...stepLines,
    "",
  ].join("\n");
}

export function upTo(count: number): number[] {
  return [...Array(count).keys()];
}

function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}
