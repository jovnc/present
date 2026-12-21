import { CAMERA_TOP, CameraEntrance, type CameraShot } from "./camera";
import type { PageEntrance } from "./page";
import type { Step } from "./presentation";

export type Keyframe = {
  page: string | null;
  pageEntrance: PageEntrance | null;
  camera: CameraShot;
  cameraEntrance: CameraEntrance;
};

export type CameraMotion = { start: CameraShot | null; to: CameraShot; entrance: CameraEntrance };

export type PageTransition = { entrance: PageEntrance; back: boolean };

export type StepMove = CameraMotion & {
  transition: (PageTransition & { arrival: CameraShot }) | null;
};

export function keyframes(steps: Step[]): Keyframe[] {
  let page: string | null = null;
  let camera = CAMERA_TOP;
  return steps.map((step) => {
    const previous = page;
    const pageChanged = step.page !== null && step.page.to !== page;
    page = step.page?.to ?? page;
    if (step.camera) camera = step.camera.shot;
    else if (pageChanged) camera = CAMERA_TOP;
    return {
      page,
      pageEntrance: pageChanged && previous !== null ? (step.page?.entrance ?? null) : null,
      camera,
      cameraEntrance: step.camera?.entrance ?? CameraEntrance.Appear,
    };
  });
}

export function pageTransition(
  frames: Keyframe[],
  from: number | null,
  to: number,
): PageTransition | null {
  if (from === to - 1) {
    const entrance = frames[to]?.pageEntrance;
    return entrance ? { entrance, back: false } : null;
  }
  if (from === to + 1) {
    const entrance = frames[from]?.pageEntrance;
    return entrance ? { entrance, back: true } : null;
  }
  return null;
}

export function cameraMotion(frames: Keyframe[], from: number | null, to: number): CameraMotion {
  const arriving = frames[to];
  if (!arriving) throw new RangeError(`No keyframe ${to}`);
  const leaving = from === null ? undefined : frames[from];
  const samePage = leaving?.page === arriving.page;
  if (from === to - 1 && leaving) {
    return {
      start: samePage ? null : CAMERA_TOP,
      to: arriving.camera,
      entrance: arriving.cameraEntrance,
    };
  }
  if (from === to + 1 && leaving && samePage) {
    return { start: null, to: arriving.camera, entrance: leaving.cameraEntrance };
  }
  return { start: null, to: arriving.camera, entrance: CameraEntrance.Appear };
}

export function stepMove(
  frames: Keyframe[],
  from: number | null,
  to: number,
  interrupted: boolean,
): StepMove {
  const motion = cameraMotion(frames, from, to);
  const page = pageTransition(frames, from, to);
  const landsOnShot = page?.back || motion.entrance === CameraEntrance.Appear;
  const left = interrupted && from !== null ? (frames[from]?.camera ?? null) : null;
  return {
    ...motion,
    start: motion.start ?? left,
    transition: page && { ...page, arrival: landsOnShot ? motion.to : CAMERA_TOP },
  };
}
