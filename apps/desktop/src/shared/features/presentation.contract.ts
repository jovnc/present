import { z } from "zod";

export const getPresentationChannel = "presentation:get";
export const getPresentationArgs = z.tuple([]);

export const showPageChannel = "presentation:show-page";
export const showPageArgs = z.tuple([z.string().nullable()]);

export const moveCameraChannel = "presentation:move-camera";
export const moveCameraArgs = z.tuple([
  z.object({ scale: z.number().positive(), x: z.number(), y: z.number() }),
  z.number().nonnegative(),
]);

export const capturePageChannel = "presentation:capture-page";
export const capturePageArgs = z.tuple([]);

export const closePresentationChannel = "presentation:close";
export const closePresentationArgs = z.tuple([]);

export const pageLaidOutChannel = "presentation:page-laid-out";
export type PageLayout = { page: string; height: number; ready: boolean };
