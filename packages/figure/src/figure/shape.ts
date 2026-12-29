import type { FigureObject } from "./object";
import type { Paint, Point, Side } from "./slide";

export enum ObjectKind {
  Text = "Text",
  Code = "Code",
  Box = "Box",
  Pill = "Pill",
  Circle = "Circle",
  Ellipse = "Ellipse",
  Triangle = "Triangle",
  Diamond = "Diamond",
  Hexagon = "Hexagon",
  Star = "Star",
  Chevron = "Chevron",
  Cylinder = "Cylinder",
  Cloud = "Cloud",
  Bubble = "Bubble",
  Page = "Page",
  Line = "Line",
  Arrow = "Arrow",
  Icon = "Icon",
  Bars = "Bars",
  Pie = "Pie",
  Plot = "Plot",
  Table = "Table",
  Bar = "Bar",
  Slice = "Slice",
  Cell = "Cell",
}

export type OutlinedKind =
  | ObjectKind.Box
  | ObjectKind.Pill
  | ObjectKind.Ellipse
  | ObjectKind.Triangle
  | ObjectKind.Diamond
  | ObjectKind.Hexagon
  | ObjectKind.Star
  | ObjectKind.Chevron
  | ObjectKind.Cylinder
  | ObjectKind.Cloud
  | ObjectKind.Bubble
  | ObjectKind.Page;

export type PartKind = ObjectKind.Bar | ObjectKind.Slice | ObjectKind.Cell;

export function isObjectKind(name: string): name is ObjectKind {
  return Object.values<string>(ObjectKind).includes(name);
}

export type Align = Side.Left | Side.Right;

export type End = Point | FigureObject;

type AutoSize = { size: number | undefined };

export type Shape = { layer: number } & (
  | { kind: ObjectKind.Text; size: number; align: Align | null; bold: boolean }
  | { kind: ObjectKind.Code | ObjectKind.Icon; size: number }
  | (AutoSize & { kind: OutlinedKind; width: number; height: number; solid: boolean })
  | (AutoSize & { kind: ObjectKind.Circle; radius: number; solid: boolean })
  | {
      kind: ObjectKind.Line | ObjectKind.Arrow;
      start: End;
      end: End;
      bend: number;
      dashed: boolean;
    }
  | { kind: ObjectKind.Bars; width: number; height: number }
  | (Part & { kind: ObjectKind.Bar; value: Amount; pitch: number; middle: number; tall: number })
  | { kind: ObjectKind.Pie; radius: number }
  | (Part & { kind: ObjectKind.Slice; value: Amount; radius: number; from: number; to: number })
  | {
      kind: ObjectKind.Plot;
      width: number;
      height: number;
      values: readonly number[];
      labels: readonly string[];
    }
  | (AutoSize & {
      kind: ObjectKind.Table;
      width: number;
      height: number;
      rows: number;
      columns: number;
    })
  | (Part &
      AutoSize & {
        kind: ObjectKind.Cell;
        offset: Point;
        width: number;
        height: number;
        bold: boolean;
      })
);

type Part = { chart: FigureObject };

type Amount = bigint | number;

export type Lines = { first: number; last: number };

export type Look = {
  x: number;
  y: number;
  opacity: number;
  drawn: number;
  grown: number;
  slot: number;
  color: Paint;
  text: string;
  lines: Lines | null;
  hidden: boolean;
};

export type Change =
  | { [Name in keyof Look]: { property: Name; from: Look[Name]; to: Look[Name] } }[keyof Look]
  | { property: "pulse"; color: Paint }
  | { property: "hop"; by: Point };

type Begins = "x" | "y" | "slot" | "opacity" | "color" | "text" | "lines";

export type PlannedChange =
  | Change
  | { [Name in Begins]: { property: Name; to: Look[Name] } }[Begins];
