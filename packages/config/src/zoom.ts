import { type CameraMove, isCameraKeyword } from "@present/core";
import { isMap, isNode, isScalar, type Node, type YAMLMap } from "yaml";
import { z } from "zod";

import { keyText, type Report } from "./report";

const rectSchema = z.tuple([z.number(), z.number(), z.number().positive(), z.number().positive()]);
const effectSchema = z.enum(["glide", "fade", "appear"]);

const UNSUPPORTED_DESTINATIONS = new Set(["pdf-page", "snapshot", "shot"]);
const UNSUPPORTED_OPTIONS = new Set(["pin", "start", "delay"]);

const FORMS = `{rect: [left, top, width, height]}, "top", "bottom", "out" or the name of an earlier zoom area`;

export type ZoomContext = {
  label: string;
  name: string | null;
  snapshots: Set<string>;
  report: Report;
};

export function readZoom(node: unknown, context: ZoomContext): CameraMove | null {
  if (isScalar(node) && typeof node.value === "string") {
    return zoomTo(node.value, "glide", node, context);
  }
  if (isMap(node)) return readLongForm(node, context);
  context.report.error(`${context.label}'s zoom must be ${FORMS}.`, node);
  return null;
}

function readLongForm(node: YAMLMap, context: ZoomContext): CameraMove | null {
  const { label, report } = context;
  const values = new Map<string, unknown>();
  let unsupportedDestination = false;

  for (const pair of node.items) {
    const key = keyText(pair);
    if (key === "rect" || key === "to" || key === "entrance") {
      values.set(key, pair.value);
    } else if (UNSUPPORTED_DESTINATIONS.has(key) || UNSUPPORTED_OPTIONS.has(key)) {
      report.unsupportedKey(key, pair.key);
      unsupportedDestination ||= UNSUPPORTED_DESTINATIONS.has(key);
    } else {
      report.error(`${label}'s zoom has an unknown key "${key}"; it must be ${FORMS}.`, pair.key);
    }
  }
  if (unsupportedDestination) return null;

  const effect = readEffect(values.get("entrance"), context);
  const rect = values.get("rect");
  const to = values.get("to");

  if (rect !== undefined && to === undefined) return zoomToRect(rect, effect, context);
  if (to !== undefined && rect === undefined && isScalar(to) && typeof to.value === "string") {
    return zoomTo(to.value, effect, to, context);
  }
  report.error(`${label}'s zoom must have either "rect" or "to"; it must be ${FORMS}.`, node);
  return null;
}

function zoomToRect(
  node: unknown,
  effect: CameraMove["effect"],
  context: ZoomContext,
): CameraMove | null {
  const value: unknown = isNode(node) ? node.toJSON() : node;
  const parsed = rectSchema.safeParse(value);
  if (!parsed.success) {
    context.report.error(
      `${context.label}'s zoom "rect" must be [left, top, width, height], with a width and height above 0; got ${JSON.stringify(value)}.`,
      node,
    );
    return null;
  }
  const [left, top, width, height] = parsed.data;
  return {
    kind: "camera",
    effect,
    target: { to: "area", area: { left, top, width, height }, name: context.name },
  };
}

function zoomTo(
  value: string,
  effect: CameraMove["effect"],
  node: Node,
  { label, name, snapshots, report }: ZoomContext,
): CameraMove | null {
  if (name !== null) {
    report.error(
      `${label}'s zoom is named "${name}" but goes to "${value}"; only a zoom area can be named, as in "zoom ${name}: {rect: [left, top, width, height]}".`,
      node,
    );
    return null;
  }
  if (isCameraKeyword(value)) return { kind: "camera", effect, target: { to: value } };
  if (snapshots.has(value)) {
    report.unsupportedKey("snapshot", node);
    return null;
  }
  return { kind: "camera", effect, target: { to: "named", name: value } };
}

function readEffect(node: unknown, { label, report }: ZoomContext): CameraMove["effect"] {
  if (node === undefined) return "glide";
  const value = isScalar(node) ? node.value : node;
  const parsed = effectSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  report.error(
    `${label}'s zoom "entrance" must be "glide", "fade" or "appear"; got ${JSON.stringify(value)}.`,
    node,
  );
  return "glide";
}
