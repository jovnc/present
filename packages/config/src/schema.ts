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

/**
 * configJsonSchema converts the Zod configSchema to a JSON Schema (draft-07).
 * e.g. camera object branch under steps.items.properties.camera.anyOf[1] allows:
 *   "to":       { "type": "string", "pattern": "^[\\w-]+$" } // top, bottom, out, or an earlier name
 *   "entrance": { "type": "string", "enum": ["glide", "fade", "appear"] }
 */
export function configJsonSchema() {
  return z.toJSONSchema(configSchema, { io: "input", target: "draft-07" });
}
