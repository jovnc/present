import type { CameraShot, Presentation, Step } from "@present/core";
import type { z } from "zod";

import { type ConfigError, ConfigErrorCode, toConfigErrors } from "./errors";
import { toCameraMove } from "./fields/camera";
import { toPageMove } from "./fields/page";
import { configSchema, type stepSchema } from "./schema";
import { type LineAt, readYaml } from "./yaml";

export type ParsedConfig =
  | { ok: true; presentation: Presentation }
  | { ok: false; errors: ConfigError[] };

export function parseConfig(text: string): ParsedConfig {
  const yaml = readYaml(text);
  if (!yaml.ok) {
    return {
      ok: false,
      errors: yaml.lines.map((line) => ({
        code: ConfigErrorCode.YamlSyntax,
        line,
      })),
    };
  }
  const result = configSchema.safeParse(yaml.data ?? {});
  if (!result.success) {
    return {
      ok: false,
      errors: toConfigErrors(result.error.issues, yaml.lineAt),
    };
  }
  return toPresentation(result.data.steps ?? [], yaml.lineAt);
}

/**
 * toPresentation converts parsed data from YAML into presentation object
 */
function toPresentation(data: z.infer<typeof stepSchema>[], lineAt: LineAt): ParsedConfig {
  const errors: ConfigError[] = [];
  const names = new Map<string, CameraShot>();
  let page: string | null = null;
  const steps = data.map((step, index): Step => {
    const newPage = step.page !== undefined && step.page.to !== page ? step.page.to : null;
    if (step.page?.entrance !== undefined && (newPage === null || page === null)) {
      errors.push({
        code: ConfigErrorCode.EntranceWithoutPageChange,
        step: index + 1,
        line: lineAt(["steps", index, "page", "entrance"]),
      });
    }
    if (newPage !== null) {
      page = newPage;
      names.clear();
    }
    const camera = step.camera ? toCameraMove(step.camera, names) : null;
    if (step.camera && !camera) {
      errors.push({
        code: ConfigErrorCode.UnknownCameraName,
        step: index + 1,
        name: step.camera.to ?? "",
        line: lineAt(["steps", index, "camera", "to"]),
      });
    }
    return { page: step.page ? toPageMove(step.page) : null, camera };
  });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, presentation: { steps } };
}
