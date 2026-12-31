export enum SettingsPage {
  General = "general",
  Shortcuts = "shortcuts",
}

export type SettingsView = { isOpen: boolean; page: SettingsPage };
