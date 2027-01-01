import type { Presentation } from "@present/core";
import { z } from "zod";

export enum PresentedKind {
  Pages = "pages",
  Figure = "figure",
}
export type Presented =
  | { kind: PresentedKind.Pages; presentation: Presentation }
  | { kind: PresentedKind.Figure; text: string };

export const getPresentedChannel = "presenting:get";
export const getPresentedArgs = z.tuple([]);

export const showPageChannel = "presenting:show-page";
export const showPageArgs = z.tuple([z.string().nullable()]);

export const moveCameraChannel = "presenting:move-camera";
export const moveCameraArgs = z.tuple([
  z.object({ scale: z.number().positive(), x: z.number(), y: z.number() }),
  z.number().nonnegative(),
]);

export const capturePageChannel = "presenting:capture-page";
export const capturePageArgs = z.tuple([]);

export const closePresentingChannel = "presenting:close";
export const closePresentingArgs = z.tuple([]);

export const pageLaidOutChannel = "presenting:page-laid-out";
export type PageLayout = { page: string; height: number; ready: boolean };

export const pageLayoutChannel = "presenting:page-layout";
export const pageCameraChannel = "presenting:page-camera";
export const pageMeasureChannel = "presenting:page-measure";
export const pageCameraShownChannel = "presenting:page-camera-shown";
