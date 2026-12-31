import { readFileSync, writeFileSync } from "node:fs";

import { type Settings, settingsSchema } from "@shared/features/settings/settings";

export function readSettings(path: string, otherwise = settingsSchema.parse({})): Settings {
  try {
    return settingsSchema.parse(JSON.parse(readFileSync(path, "utf8")));
  } catch {
    return otherwise;
  }
}

export function writeSettings(path: string, settings: Settings) {
  writeFileSync(path, `${JSON.stringify(settings, null, 2)}\n`);
}
