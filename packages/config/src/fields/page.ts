import { PageEntranceType, type PageMove, Side } from "@present/core";
import { z } from "zod";

import { ConfigErrorCode, refinedError } from "../errors";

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
      context.addIssue(refinedError(ConfigErrorCode.FromNotValid, ["from"]));
    }
  });

export const pageSchema = z.union([
  z
    .string()
    .min(1)
    .transform((to): z.infer<typeof pageObjectSchema> => ({ to })),
  pageObjectSchema,
]);

export type PageData = z.infer<typeof pageSchema>;

export function toPageMove({
  to,
  entrance: type = PageEntranceType.Slide,
  from = Side.Right,
}: PageData): PageMove {
  return { to, entrance: type === PageEntranceType.Push ? { type, from } : { type } };
}
