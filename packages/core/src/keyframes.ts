import type { Area, CameraTarget } from "./canvas";
import type { CameraMove, Step } from "./presentation";

export type Keyframe = { page: string | null; camera: CameraTarget };

export type StepProblem = { step: number; message: string };

type Walk = { page: string | null; camera: CameraTarget; zoomAreas: Map<string, Area> };

const TOP: CameraTarget = { to: "top" };

export function walkSteps(steps: Step[]): { keyframes: Keyframe[]; problems: StepProblem[] } {
  const keyframes: Keyframe[] = [];
  const problems: StepProblem[] = [];
  let walk: Walk = { page: null, camera: TOP, zoomAreas: new Map() };

  steps.forEach((step, index) => {
    if (step.page !== null) {
      walk = { page: step.page, camera: TOP, zoomAreas: new Map() };
    }
    for (const element of step.elements) {
      switch (element.kind) {
        case "camera": {
          const problem = moveCamera(walk, element);
          if (problem) problems.push({ step: index, message: `Step ${index + 1} ${problem}` });
          break;
        }
      }
    }
    keyframes.push({ page: walk.page, camera: walk.camera });
  });

  return { keyframes, problems };
}

function moveCamera(walk: Walk, { target }: CameraMove): string | null {
  switch (target.to) {
    case "area":
      walk.camera = { to: "area", area: target.area };
      if (target.name !== null) walk.zoomAreas.set(target.name, target.area);
      return null;
    case "named": {
      const area = walk.zoomAreas.get(target.name);
      if (!area) {
        return `zooms back to "${target.name}", but no earlier step names a zoom area "${target.name}" on its page; name one first, as in "zoom ${target.name}: {rect: [left, top, width, height]}".`;
      }
      walk.camera = { to: "area", area };
      return null;
    }
    default:
      walk.camera = { to: target.to };
      return null;
  }
}
