import type { CameraMove } from "./camera";

export type Step = { page: string | null; camera: CameraMove | null };

export type Presentation = { steps: Step[] };
