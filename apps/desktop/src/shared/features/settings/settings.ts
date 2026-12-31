import { z } from "zod";

import { ANIMATION_LENGTHS, CODE_SIZES, PanelTab, Theme } from "./constants";

const shortcut = z.string().min(1).nullable().optional();

const fields = {
  theme: z.enum(Theme),
  snapping: z.boolean(),
  animationLength: within(ANIMATION_LENGTHS),
  codeSize: within(CODE_SIZES),
  showPanel: z.boolean(),
  panelTab: z.enum(PanelTab),
  showTimeline: z.boolean(),
  shortcuts: z.record(z.string(), shortcut.catch(undefined)),
};

export const settingsSchema = z.object({
  theme: fields.theme.catch(Theme.System),
  snapping: fields.snapping.catch(true),
  animationLength: fields.animationLength.catch(0.6),
  codeSize: fields.codeSize.catch(12.5),
  showPanel: fields.showPanel.catch(true),
  panelTab: fields.panelTab.catch(PanelTab.Format),
  showTimeline: fields.showTimeline.catch(true),
  shortcuts: fields.shortcuts.catch({}),
});
export type Settings = z.infer<typeof settingsSchema>;

export const settingsChangeSchema = z.object(fields).partial();

function within({ min, max }: { min: number; max: number }) {
  return z.number().min(min).max(max);
}
