import type { CameraShot, Presentation, Step } from "@present/core";
import type { z } from "zod";

import { toCameraMove } from "./fields/camera";
import { toPageMove } from "./fields/page";
import { type ConfigIssue, ConfigIssueCode } from "./issues/codes";
import { toConfigIssues } from "./issues/zod-issues";
import { configSchema, type stepSchema } from "./schema";
import { type LineAt, readYaml } from "./yaml";

export type ParsedConfig =
  | { ok: true; presentation: Presentation }
  | { ok: false; issues: ConfigIssue[] };

export function parseConfig(text: string): ParsedConfig {
  const yaml = readYaml(text);
  if (!yaml.ok) {
    return {
      ok: false,
      issues: yaml.lines.map((line) => ({ code: ConfigIssueCode.YamlSyntax, line })),
    };
  }
  const result = configSchema.safeParse(yaml.data ?? {});
  if (!result.success) {
    return { ok: false, issues: toConfigIssues(result.error.issues, yaml.lineAt) };
  }
  return toPresentation(result.data.steps ?? [], yaml.lineAt);
}

function toPresentation(data: z.infer<typeof stepSchema>[], lineAt: LineAt): ParsedConfig {
  const issues: ConfigIssue[] = [];
  const names = new Map<string, CameraShot>();
  let page: string | null = null;
  const steps = data.map((step, index): Step => {
    const newPage = step.page !== undefined && step.page.to !== page ? step.page.to : null;
    if (step.page?.entrance !== undefined && (newPage === null || page === null)) {
      issues.push({
        code: ConfigIssueCode.EntranceWithoutPageChange,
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
      issues.push({
        code: ConfigIssueCode.UnknownCameraName,
        step: index + 1,
        name: step.camera.to ?? "",
        line: lineAt(["steps", index, "camera", "to"]),
      });
    }
    return { page: step.page ? toPageMove(step.page) : null, camera };
  });
  return issues.length > 0 ? { ok: false, issues } : { ok: true, presentation: { steps } };
}
