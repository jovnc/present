import { type AnimationName, type MakeableKind, ObjectKind, WEB_PAGE } from "@present/figure";
import {
  ArrowRight,
  ChartColumn,
  ChartLine,
  ChartPie,
  ChevronRight,
  Circle,
  Cloud,
  Code,
  Database,
  Diamond,
  Ellipse,
  File,
  Globe,
  Hexagon,
  ImageIcon,
  type LucideIcon,
  MessageSquare,
  Minus,
  MoveUpRight,
  RectangleHorizontal,
  ShapesIcon,
  Smile,
  Square,
  Star,
  Table,
  Triangle,
  Type,
} from "lucide-react";

export enum Section {
  Text = "text",
  Shapes = "shapes",
  Lines = "lines",
  Charts = "charts",
  Icons = "icons",
  Image = "image",
  WebPage = "webPage",
}

type ElementKind = Exclude<MakeableKind, ObjectKind.Icon | ObjectKind.Image>;

export type ElementName = "Title" | ElementKind;

export type TileName = ElementName | ObjectKind.Image | typeof WEB_PAGE;

type WithIcon = { Icon: LucideIcon };

const ELEMENTS: Record<TileName, { section: Section }> & Record<ElementKind, WithIcon> = {
  Title: { section: Section.Text },
  [ObjectKind.Text]: { section: Section.Text, Icon: Type },
  [ObjectKind.Code]: { section: Section.Text, Icon: Code },
  [ObjectKind.Image]: { section: Section.Image },
  [WEB_PAGE]: { section: Section.WebPage },
  [ObjectKind.Box]: { section: Section.Shapes, Icon: Square },
  [ObjectKind.Pill]: { section: Section.Shapes, Icon: RectangleHorizontal },
  [ObjectKind.Circle]: { section: Section.Shapes, Icon: Circle },
  [ObjectKind.Ellipse]: { section: Section.Shapes, Icon: Ellipse },
  [ObjectKind.Triangle]: { section: Section.Shapes, Icon: Triangle },
  [ObjectKind.Diamond]: { section: Section.Shapes, Icon: Diamond },
  [ObjectKind.Hexagon]: { section: Section.Shapes, Icon: Hexagon },
  [ObjectKind.Star]: { section: Section.Shapes, Icon: Star },
  [ObjectKind.Chevron]: { section: Section.Shapes, Icon: ChevronRight },
  [ObjectKind.Bubble]: { section: Section.Shapes, Icon: MessageSquare },
  [ObjectKind.Cylinder]: { section: Section.Shapes, Icon: Database },
  [ObjectKind.Cloud]: { section: Section.Shapes, Icon: Cloud },
  [ObjectKind.Page]: { section: Section.Shapes, Icon: File },
  [ObjectKind.Arrow]: { section: Section.Lines, Icon: ArrowRight },
  [ObjectKind.Line]: { section: Section.Lines, Icon: Minus },
  [ObjectKind.Bars]: { section: Section.Charts, Icon: ChartColumn },
  [ObjectKind.Plot]: { section: Section.Charts, Icon: ChartLine },
  [ObjectKind.Pie]: { section: Section.Charts, Icon: ChartPie },
  [ObjectKind.Table]: { section: Section.Charts, Icon: Table },
};

export const SECTIONS: Record<Section, WithIcon & { isDrawn?: boolean }> = {
  [Section.Text]: { Icon: Type },
  [Section.Shapes]: { Icon: ShapesIcon, isDrawn: true },
  [Section.Lines]: { Icon: MoveUpRight, isDrawn: true },
  [Section.Charts]: { Icon: ChartColumn },
  [Section.Icons]: { Icon: Smile },
  [Section.Image]: { Icon: ImageIcon },
  [Section.WebPage]: { Icon: Globe },
};

export const KINDS: Record<ObjectKind, WithIcon> = {
  ...ELEMENTS,
  [ObjectKind.Icon]: { Icon: Smile },
  [ObjectKind.Image]: { Icon: ImageIcon },
  [ObjectKind.Bar]: { Icon: ChartColumn },
  [ObjectKind.Slice]: { Icon: ChartPie },
  [ObjectKind.Cell]: { Icon: Table },
};

export const TILES = Object.keys(ELEMENTS).filter(isTile);

export function tilesIn(section: Section): TileName[] {
  return TILES.filter((name) => ELEMENTS[name].section === section);
}

export function sectionOf(kind: MakeableKind): Section {
  return kind === ObjectKind.Icon ? Section.Icons : ELEMENTS[kind].section;
}

export function isDrawn(kind: MakeableKind): boolean {
  return SECTIONS[sectionOf(kind)].isDrawn === true;
}

function isTile(name: string): name is TileName {
  return Object.hasOwn(ELEMENTS, name);
}

export enum Effect {
  Appear = "appear",
  Move = "move",
  Change = "change",
  Disappear = "disappear",
}

export const EFFECT_COLORS: Record<Effect, string> = {
  [Effect.Appear]: "var(--slide-green)",
  [Effect.Move]: "var(--slide-blue)",
  [Effect.Change]: "var(--slide-orange)",
  [Effect.Disappear]: "var(--slide-red)",
};

export const EFFECTS: Record<AnimationName, Effect> = {
  fade_in: Effect.Appear,
  draw: Effect.Appear,
  grow: Effect.Appear,
  glide_to: Effect.Move,
  swap: Effect.Move,
  recolor: Effect.Change,
  pulse: Effect.Change,
  change_to: Effect.Change,
  highlight: Effect.Change,
  fade_out: Effect.Disappear,
};
