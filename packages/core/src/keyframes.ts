import { CAMERA_TOP, CameraEntrance, type CameraShot } from "./camera";
import type { Step } from "./presentation";

export type Keyframe = { page: string | null; camera: CameraShot; entrance: CameraEntrance };

export type CameraMotion = { start: CameraShot | null; to: CameraShot; entrance: CameraEntrance };

export function keyframes(steps: Step[]): Keyframe[] {
  let page: string | null = null;
  let camera = CAMERA_TOP;
  return steps.map((step) => {
    const pageChanged = step.page !== null && step.page !== page;
    page = step.page ?? page;
    if (step.camera) camera = step.camera.shot;
    else if (pageChanged) camera = CAMERA_TOP;
    return { page, camera, entrance: step.camera?.entrance ?? CameraEntrance.Appear };
  });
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
      entrance: arriving.entrance,
    };
  }
  if (from === to + 1 && leaving && samePage) {
    return { start: null, to: arriving.camera, entrance: leaving.entrance };
  }
  return { start: null, to: arriving.camera, entrance: CameraEntrance.Appear };
}
