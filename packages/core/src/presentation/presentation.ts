import type { CameraMove } from "./camera";
import type { PageMove } from "./page";

export type Step = { page: PageMove | null; camera: CameraMove | null };

export type Presentation = { steps: Step[] };
