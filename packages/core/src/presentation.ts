import type { Area, CameraEffect, CameraKeyword } from "./canvas";

export type ZoomArea = { to: "area"; area: Area; name: string | null };

export type CameraMove = {
  kind: "camera";
  effect: CameraEffect;
  target: ZoomArea | { to: CameraKeyword } | { to: "named"; name: string };
};

export type StepElement = CameraMove;

export type Step = {
  name: string | null;
  description: string;
  notes: string;
  page: string | null;
  elements: StepElement[];
};

export type NamedPage = { name: string; location: string };

export type Presentation = { pages: NamedPage[]; steps: Step[] };
