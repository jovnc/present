import { CAMERA_TOP, CameraEntrance, type CameraShot } from "../presentation/camera";
import type { PageEntrance } from "../presentation/page";
import type { Keyframe } from "./keyframes";

export type PageTransition = { entrance: PageEntrance; back: boolean };

export type StepMove = { to: CameraShot; entrance: CameraEntrance } & (
  | { transition: PageTransition; start: CameraShot }
  | { transition: null; start: CameraShot | null }
);

export function stepMove(
  frames: Keyframe[],
  from: number | null,
  to: number,
  interrupted: boolean,
): StepMove {
  const arriving = frames[to];
  if (!arriving) throw new RangeError(`No keyframe ${to}`);
  const shot = arriving.camera;
  const leaving = from === null ? undefined : frames[from];
  const interruptedShot = interrupted && leaving ? leaving.camera : null;

  const forward = from === to - 1;
  const back = from === to + 1;
  if (!leaving || (!forward && !back)) {
    return { transition: null, start: interruptedShot, to: shot, entrance: CameraEntrance.Appear };
  }

  const crossed = forward ? arriving : leaving;
  const pageChanges = leaving.page !== arriving.page || crossed.pageEntrance !== null;
  const entrance = back && pageChanges ? CameraEntrance.Appear : crossed.cameraEntrance;
  if (crossed.pageEntrance) {
    return {
      transition: { entrance: crossed.pageEntrance, back },
      start: entrance === CameraEntrance.Appear ? shot : CAMERA_TOP,
      to: shot,
      entrance,
    };
  }
  const start = forward && pageChanges ? CAMERA_TOP : interruptedShot;
  return { transition: null, start, to: shot, entrance };
}
