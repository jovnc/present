import { type IconName, type MakeableKind, ObjectKind } from "@present/figure";

export enum Section {
  Text = "text",
  Shapes = "shapes",
  Lines = "lines",
  Charts = "charts",
}

export type ElementName = "Title" | Exclude<MakeableKind, ObjectKind.Icon>;

export const SECTIONS: Record<Section, readonly ElementName[]> = {
  [Section.Text]: ["Title", ObjectKind.Text, ObjectKind.Code],
  [Section.Shapes]: [
    ObjectKind.Box,
    ObjectKind.Pill,
    ObjectKind.Circle,
    ObjectKind.Ellipse,
    ObjectKind.Triangle,
    ObjectKind.Diamond,
    ObjectKind.Hexagon,
    ObjectKind.Star,
    ObjectKind.Chevron,
    ObjectKind.Bubble,
    ObjectKind.Cylinder,
    ObjectKind.Cloud,
    ObjectKind.Page,
  ],
  [Section.Lines]: [ObjectKind.Arrow, ObjectKind.Line],
  [Section.Charts]: [ObjectKind.Bars, ObjectKind.Plot, ObjectKind.Pie, ObjectKind.Table],
};

export const COMMON_ICONS = [
  "user",
  "users",
  "laptop",
  "smartphone",
  "server",
  "database",
  "cloud",
  "globe",
  "lock",
  "key",
  "shield-check",
  "mail",
  "message-circle",
  "bell",
  "calendar",
  "clock",
  "search",
  "settings",
  "file-text",
  "folder",
  "image",
  "heart",
  "thumbs-up",
  "check",
  "x",
  "triangle-exclamation-point",
  "lightbulb",
  "rocket",
  "target",
  "trophy",
  "shopping-cart",
  "credit-card",
  "banknote",
  "house",
  "building-complex",
  "map-pin",
] as const satisfies readonly IconName[];

export const ICON_BEFORE: IconName = "star";
export const ICON_AFTER: IconName = "heart";
