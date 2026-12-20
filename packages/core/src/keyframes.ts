import type { Step } from "./presentation";

export type Keyframe = { page: string | null };

export function keyframes(steps: Step[]): Keyframe[] {
  let page: string | null = null;
  return steps.map((step) => {
    page = step.page ?? page;
    return { page };
  });
}
