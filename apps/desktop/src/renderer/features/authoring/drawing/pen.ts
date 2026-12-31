export const STROKE = 0.4;
export const FAINT_PEN = { strokeOpacity: 0.35, strokeWidth: STROKE / 2 };

export function penAt(drawn: number) {
  return {
    pathLength: 1,
    ...(drawn < 1 && { strokeDasharray: "1 1", strokeDashoffset: 1 - drawn }),
  };
}
