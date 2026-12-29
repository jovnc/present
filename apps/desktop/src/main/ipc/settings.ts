import {
  changeSettingsArgs,
  changeSettingsChannel,
  getSettingsArgs,
  getSettingsChannel,
} from "@shared/features/settings/ipc";

import { changeSettings, currentSettings } from "../features/settings/settings";
import { handle } from "./handle";

export function registerSettingsIpc() {
  handle(getSettingsChannel, getSettingsArgs, currentSettings);
  handle(changeSettingsChannel, changeSettingsArgs, changeSettings);
}
