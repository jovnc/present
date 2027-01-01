import { onCircle, type Point } from "@present/figure";

export function slicePath(center: Point, radius: number, from: number, to: number): string {
  const { x: across, y: down } = center;
  if (to - from >= 1) {
    const halves = [across + radius, across - radius].map(
      (x) => `A ${radius} ${radius} 0 0 1 ${x} ${down}`,
    );
    return `M ${across - radius} ${down} ${halves.join(" ")} Z`;
  }
  const [start, end] = [from, to].map((turn) => {
    const { x, y } = onCircle(center, radius, turn);
    return `${x} ${y}`;
  });
  const isLarge = to - from > 0.5 ? 1 : 0;
  return `M ${across} ${down} L ${start} A ${radius} ${radius} 0 ${isLarge} 1 ${end} Z`;
}
