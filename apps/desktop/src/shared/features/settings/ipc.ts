import { z } from "zod";

import { settingsChangeSchema } from "./settings";

export const getSettingsChannel = "settings:get";
export const getSettingsArgs = z.tuple([]);

export const changeSettingsChannel = "settings:change";
export const changeSettingsArgs = z.tuple([settingsChangeSchema]);

export const settingsChangedChannel = "settings:changed";

export const openSettingsChannel = "settings:open";
