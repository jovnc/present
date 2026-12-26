import type { core, z } from "zod";

import type { CameraData } from "./fields/camera";
import type { PageData } from "./fields/page";
import type { configSchema, stepSchema } from "./schema";
import type { LineAt, Path } from "./yaml";

export enum ConfigErrorCode {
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

const STEP_ERROR_CODES = [
  ConfigErrorCode.StepNotMapping,
  ConfigErrorCode.PageNotValid,
  ConfigErrorCode.PageEntranceNotValid,
  ConfigErrorCode.FromNotValid,
  ConfigErrorCode.EntranceWithoutPageChange,
  ConfigErrorCode.CameraNotValid,
  ConfigErrorCode.CameraNameNotValid,
  ConfigErrorCode.NameWithoutArea,
  ConfigErrorCode.BoxNotValid,
  ConfigErrorCode.FitNotValid,
  ConfigErrorCode.CameraEntranceNotValid,
] as const;

export type StepErrorCode = (typeof STEP_ERROR_CODES)[number];

type OptionErrorCode = ConfigErrorCode.StepsNotList;

type UnknownFieldKeyCode = ConfigErrorCode.UnknownPageKey | ConfigErrorCode.UnknownCameraKey;

type StepFieldCodes = {
  unknownKey: UnknownFieldKeyCode;
  notValid: StepErrorCode;
  parts: Record<string, StepErrorCode>;
};

export type ConfigError = { line: number | null } & (
  | { code: ConfigErrorCode.YamlSyntax }
  | { code: ConfigErrorCode.ConfigNotMapping }
  | { code: ConfigErrorCode.UnknownConfigKey; key: string; allowed: string[] }
  | { code: ConfigErrorCode.StepsNotList }
  | { code: StepErrorCode; step: number }
  | {
      code: ConfigErrorCode.UnknownStepKey | UnknownFieldKeyCode;
      step: number;
      key: string;
      allowed: string[];
    }
  | { code: ConfigErrorCode.UnknownCameraName; step: number; name: string }
);

const OPTION_CODES: Record<string, OptionErrorCode> = {
  steps: ConfigErrorCode.StepsNotList,
} satisfies Record<keyof z.infer<typeof configSchema>, OptionErrorCode>;

const STEP_FIELD_CODES: Record<string, StepFieldCodes> = {
  page: {
    unknownKey: ConfigErrorCode.UnknownPageKey,
    notValid: ConfigErrorCode.PageNotValid,
    parts: {
      to: ConfigErrorCode.PageNotValid,
      entrance: ConfigErrorCode.PageEntranceNotValid,
      from: ConfigErrorCode.FromNotValid,
    } satisfies Record<keyof PageData, StepErrorCode>,
  },
  camera: {
    unknownKey: ConfigErrorCode.UnknownCameraKey,
    notValid: ConfigErrorCode.CameraNotValid,
    parts: {
      name: ConfigErrorCode.CameraNameNotValid,
      to: ConfigErrorCode.CameraNotValid,
      box: ConfigErrorCode.BoxNotValid,
      fit: ConfigErrorCode.FitNotValid,
      entrance: ConfigErrorCode.CameraEntranceNotValid,
    } satisfies Record<keyof CameraData, StepErrorCode>,
  },
} satisfies Record<keyof z.infer<typeof stepSchema>, StepFieldCodes>;

export function toConfigErrors(errors: core.$ZodIssue[], lineAt: LineAt): ConfigError[] {
  return errors.flatMap(unwrapUnions).flatMap((error) => toConfigError(error, lineAt));
}

/**
 * refinedError turns StepErrorCode -> refined Zod custom error
 */
export function refinedError(code: StepErrorCode, path: string[] = []) {
  return { code: "custom" as const, path, params: { code } };
}

/**
 * refinedCode turns refined Zod custom error -> StepErrorCode
 */
function refinedCode(error: core.$ZodIssue): StepErrorCode | undefined {
  if (error.code !== "custom") return undefined;
  return STEP_ERROR_CODES.find((code) => code === error.params?.code);
}

function unwrapUnions(error: core.$ZodIssue): core.$ZodIssue[] {
  if (error.code !== "invalid_union") return [error];
  const matching = error.errors.find(
    (errors) => !errors.every((inner) => inner.code === "invalid_type" && inner.path.length === 0),
  );
  if (!matching) return [error];
  return matching.flatMap((inner) =>
    unwrapUnions({ ...inner, path: [...error.path, ...inner.path] }),
  );
}

function toConfigError(error: core.$ZodIssue, lineAt: LineAt): ConfigError[] {
  const path = error.path.filter((part) => typeof part !== "symbol");
  return error.code === "unrecognized_keys"
    ? error.keys.map((key) => unknownKey(key, path, lineAt(path, key)))
    : [wrongValue(refinedCode(error), path, lineAt(path))];
}

function unknownKey(key: string, [, index, field = ""]: Path, line: number | null): ConfigError {
  if (typeof index !== "number") {
    const allowed = Object.keys(OPTION_CODES);
    return { code: ConfigErrorCode.UnknownConfigKey, key, allowed, line };
  }
  const codes = STEP_FIELD_CODES[field];
  const code = codes?.unknownKey ?? ConfigErrorCode.UnknownStepKey;
  const allowed = Object.keys(codes?.parts ?? STEP_FIELD_CODES);
  return { code, step: index + 1, key, allowed, line };
}

function wrongValue(
  refined: StepErrorCode | undefined,
  [option = "", index, field = "", part = ""]: Path,
  line: number | null,
): ConfigError {
  if (option !== "steps" || typeof index !== "number") {
    return {
      code: OPTION_CODES[option] ?? ConfigErrorCode.ConfigNotMapping,
      line,
    };
  }
  const step = index + 1;
  const codes = STEP_FIELD_CODES[field];
  if (!codes) return { code: ConfigErrorCode.StepNotMapping, step, line };
  return { code: refined ?? codes.parts[part] ?? codes.notValid, step, line };
}
