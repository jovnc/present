import { z } from "zod";

const fields = {
  showCode: z.boolean().nullable(),
  showTimeline: z.boolean(),
};

export const settingsSchema = z.object({
  showCode: fields.showCode.catch(null),
  showTimeline: fields.showTimeline.catch(true),
});
export type Settings = z.infer<typeof settingsSchema>;

export const settingsChangeSchema = z.object(fields).partial();
