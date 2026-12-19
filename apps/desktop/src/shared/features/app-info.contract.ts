import { z } from "zod";

export const getAppInfoChannel = "app-info:get";

export const getAppInfoArgs = z.tuple([]);

export const appInfoSchema = z.object({
  name: z.string(),
  version: z.string(),
  platform: z.string(),
});

export type AppInfo = z.infer<typeof appInfoSchema>;
