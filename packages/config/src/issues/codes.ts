export enum ConfigIssueCode {
  YamlSyntax = "yamlSyntax",
  ConfigNotMapping = "configNotMapping",
  UnknownConfigKey = "unknownConfigKey",
  StepsNotList = "stepsNotList",
  StepNotMapping = "stepNotMapping",
  UnknownStepKey = "unknownStepKey",
  PageNotValid = "pageNotValid",
  UnknownPageKey = "unknownPageKey",
  PageEntranceNotValid = "pageEntranceNotValid",
  FromNotValid = "fromNotValid",
  EntranceWithoutPageChange = "entranceWithoutPageChange",
  CameraNotValid = "cameraNotValid",
  UnknownCameraKey = "unknownCameraKey",
  CameraNameNotValid = "cameraNameNotValid",
  NameWithoutArea = "nameWithoutArea",
  BoxNotValid = "boxNotValid",
  FitNotValid = "fitNotValid",
  CameraEntranceNotValid = "cameraEntranceNotValid",
  UnknownCameraName = "unknownCameraName",
}

export const STEP_ISSUE_CODES = [
  ConfigIssueCode.StepNotMapping,
  ConfigIssueCode.PageNotValid,
  ConfigIssueCode.PageEntranceNotValid,
  ConfigIssueCode.FromNotValid,
  ConfigIssueCode.EntranceWithoutPageChange,
  ConfigIssueCode.CameraNotValid,
  ConfigIssueCode.CameraNameNotValid,
  ConfigIssueCode.NameWithoutArea,
  ConfigIssueCode.BoxNotValid,
  ConfigIssueCode.FitNotValid,
  ConfigIssueCode.CameraEntranceNotValid,
] as const;

export type StepIssueCode = (typeof STEP_ISSUE_CODES)[number];

export type UnknownFieldKeyCode = ConfigIssueCode.UnknownPageKey | ConfigIssueCode.UnknownCameraKey;

export type StepFieldCodes = {
  unknownKey: UnknownFieldKeyCode;
  notValid: StepIssueCode;
  parts: Record<string, StepIssueCode>;
};

export type ConfigIssue = { line: number | null } & (
  | { code: ConfigIssueCode.YamlSyntax }
  | { code: ConfigIssueCode.ConfigNotMapping }
  | { code: ConfigIssueCode.UnknownConfigKey; key: string; allowed: string[] }
  | { code: ConfigIssueCode.StepsNotList }
  | { code: StepIssueCode; step: number }
  | {
      code: ConfigIssueCode.UnknownStepKey | UnknownFieldKeyCode;
      step: number;
      key: string;
      allowed: string[];
    }
  | { code: ConfigIssueCode.UnknownCameraName; step: number; name: string }
);
