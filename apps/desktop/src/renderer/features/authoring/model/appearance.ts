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
  Hexagon,
  type LucideIcon,
  MessageSquare,
  Minus,
  RectangleHorizontal,
  Smile,
  Square,
  Star,
  Table,
  Triangle,
  Type,
} from "lucide-react";

export enum Section {
  Text = "text",
  Web = "web",
  Shapes = "shapes",
  Lines = "lines",
  Charts = "charts",
}

type ElementKind = Exclude<MakeableKind, ObjectKind.Icon>;

export type ElementName = "Title" | ElementKind;

export type TileName = ElementName | typeof WEB_PAGE;

type WithIcon = { Icon: LucideIcon };

const ELEMENTS: Record<TileName, { section: Section }> & Record<ElementKind, WithIcon> = {
  Title: { section: Section.Text },
  [ObjectKind.Text]: { section: Section.Text, Icon: Type },
  [ObjectKind.Code]: { section: Section.Text, Icon: Code },
  [WEB_PAGE]: { section: Section.Web },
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

const DRAWN = [Section.Shapes, Section.Lines];

export const KINDS: Record<ObjectKind, WithIcon> = {
  ...ELEMENTS,
  [ObjectKind.Icon]: { Icon: Smile },
  [ObjectKind.Bar]: { Icon: ChartColumn },
  [ObjectKind.Slice]: { Icon: ChartPie },
  [ObjectKind.Cell]: { Icon: Table },
};

export function tilesIn(section: Section): TileName[] {
  return Object.keys(ELEMENTS)
    .filter(isTile)
    .filter((name) => ELEMENTS[name].section === section);
}

export function isDrawn(kind: MakeableKind): boolean {
  return kind !== ObjectKind.Icon && DRAWN.includes(ELEMENTS[kind].section);
}

function isTile(name: string): name is TileName {
  return Object.hasOwn(ELEMENTS, name);
}

const [ENTERS, MOVES, CHANGES, LEAVES] = [
  "var(--slide-green)",
  "var(--slide-blue)",
  "var(--slide-orange)",
  "var(--slide-red)",
] as const;

export const ANIMATION_COLORS: Record<AnimationName, string> = {
  fade_in: ENTERS,
  draw: ENTERS,
  grow: ENTERS,
  glide_to: MOVES,
  swap: MOVES,
  recolor: CHANGES,
  pulse: CHANGES,
  change_to: CHANGES,
  highlight: CHANGES,
  fade_out: LEAVES,
};
