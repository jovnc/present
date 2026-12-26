import { PageEntranceType, type PageMove, Side } from "@present/core";
import { z } from "zod";

import { ConfigIssueCode, type StepFieldCodes, type StepIssueCode } from "../issues/codes";
import { refinedIssue } from "../issues/refined";

const pageObjectSchema = z
  .strictObject({
    to: z.string().min(1).describe("An https:// URL, or a file next to the presentation."),
    entrance: z
      .enum(PageEntranceType)
      .optional()
      .describe("How the page comes in: slide (the default), push or load."),
    from: z
      .enum(Side)
      .optional()
      .describe("The side a push comes in from: right (the default) or left."),
  })
  .superRefine((page, context) => {
    if (page.from !== undefined && page.entrance !== PageEntranceType.Push) {
      context.addIssue(refinedIssue(ConfigIssueCode.FromNotValid, ["from"]));
    }
  });

export const pageSchema = z.union([
  z
    .string()
    .min(1)
    .transform((to): z.infer<typeof pageObjectSchema> => ({ to })),
  pageObjectSchema,
]);

type PageData = z.infer<typeof pageSchema>;

export const pageCodes: StepFieldCodes = {
  unknownKey: ConfigIssueCode.UnknownPageKey,
  notValid: ConfigIssueCode.PageNotValid,
  parts: {
    to: ConfigIssueCode.PageNotValid,
    entrance: ConfigIssueCode.PageEntranceNotValid,
    from: ConfigIssueCode.FromNotValid,
  } satisfies Record<keyof PageData, StepIssueCode>,
};

export function toPageMove({
  to,
  entrance: type = PageEntranceType.Slide,
  from = Side.Right,
}: PageData): PageMove {
  return { to, entrance: type === PageEntranceType.Push ? { type, from } : { type } };
}
