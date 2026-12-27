import { CAMERA_TOP, CameraEntrance, type CameraShot } from "../presentation/camera";
import type { PageEntrance } from "../presentation/page";
import type { Step } from "../presentation/presentation";

export type Keyframe = {
  page: string | null;
  pageEntrance: PageEntrance | null;
  camera: CameraShot;
  cameraEntrance: CameraEntrance;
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
