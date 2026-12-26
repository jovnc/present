import { z } from "zod";

import { cameraSchema } from "./fields/camera";
import { pageSchema } from "./fields/page";

export const stepSchema = z.strictObject({
  page: pageSchema
    .optional()
    .describe(
      "Shown from this step: an https:// URL, a file next to the presentation, or {to, entrance, from}.",
    ),
  camera: cameraSchema
    .optional()
    .describe("Where the camera goes: top, bottom, out, a name, or {box | fit | to, ...}."),
});

export const configSchema = z.strictObject({
  steps: z.array(stepSchema).optional().describe("Each step is one click."),
});
