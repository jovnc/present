import { CameraEntrance, CameraKeyword, type CameraMove, type CameraShot } from "@present/core";
import { z } from "zod";

import { ConfigIssueCode, type StepFieldCodes, type StepIssueCode } from "../issues/codes";
import { refinedIssue } from "../issues/refined";

const NAME = /^[\w-]+$/;
const KEYWORDS = new Map<string, CameraKeyword>(
  Object.values(CameraKeyword).map((keyword) => [keyword, keyword]),
);
const RESERVED_NAMES = new Set([...KEYWORDS.keys(), "back"]);

const cameraObjectSchema = z
  .strictObject({
    name: z
      .string()
      .regex(NAME)
      .refine((name) => !RESERVED_NAMES.has(name))
      .optional()
      .describe("Names this box or fit, so a later step on this page can go back to it."),
    to: z
      .string()
      .regex(NAME)
      .optional()
      .describe("top, bottom, out, or a name given earlier on this page."),
    box: z
      .tuple([z.number(), z.number(), z.number().positive()])
      .optional()
      .describe(
        "[left, top, size]: exactly what the audience sees, 16:9. Left and size are % of a screen's width, top is % of its height.",
      ),
    fit: z
      .tuple([z.number(), z.number(), z.number().positive(), z.number().positive()])
      .optional()
      .describe(
        "[left, top, width, height]: a region shown whole, widened to 16:9 and kept inside the page. Left and width are % of a screen's width, top and height % of its height.",
      ),
    entrance: z
      .enum(CameraEntrance)
      .optional()
      .describe("How the camera gets there: glide (the default), fade or appear."),
  })
  .superRefine((camera, context) => {
    const targets = [camera.to, camera.box, camera.fit].filter((target) => target !== undefined);
    if (targets.length !== 1) {
      context.addIssue(refinedIssue(ConfigIssueCode.CameraNotValid));
    } else if (camera.name !== undefined && camera.to !== undefined) {
      context.addIssue(refinedIssue(ConfigIssueCode.NameWithoutArea, ["name"]));
    }
  });

export const cameraSchema = z.union([
  z
    .string()
    .regex(NAME)
    .transform((to): z.infer<typeof cameraObjectSchema> => ({ to })),
  cameraObjectSchema,
]);

type CameraData = z.infer<typeof cameraSchema>;

export const cameraCodes: StepFieldCodes = {
  unknownKey: ConfigIssueCode.UnknownCameraKey,
  notValid: ConfigIssueCode.CameraNotValid,
  parts: {
    name: ConfigIssueCode.CameraNameNotValid,
    to: ConfigIssueCode.CameraNotValid,
    box: ConfigIssueCode.BoxNotValid,
    fit: ConfigIssueCode.FitNotValid,
    entrance: ConfigIssueCode.CameraEntranceNotValid,
  } satisfies Record<keyof CameraData, StepIssueCode>,
};

export function toCameraMove(
  camera: CameraData,
  names: Map<string, CameraShot>,
): CameraMove | null {
  const shot = cameraShot(camera, names);
  if (!shot) return null;
  if (camera.name !== undefined) names.set(camera.name, shot);
  return { shot, entrance: camera.entrance ?? CameraEntrance.Glide };
}

function cameraShot(
  { to = "", box, fit }: CameraData,
  names: Map<string, CameraShot>,
): CameraShot | null {
  if (box) {
    const [left, top, size] = box;
    return { box: { left, top, size } };
  }
  if (fit) {
    const [left, top, width, height] = fit;
    return { fit: { left, top, width, height } };
  }
  const keyword = KEYWORDS.get(to);
  return keyword ? { keyword } : (names.get(to) ?? null);
}
