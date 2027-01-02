import {
  type Drawn,
  hasOutline,
  labelShift,
  ObjectKind,
  type OutlinedKind,
  outlineOf,
  Side,
} from "@present/figure";

import { Bar } from "./bar";
import { CellFrame } from "./cell-frame";
import { IconDrawing } from "./icon-drawing";
import { ImageDrawing } from "./image-drawing";
import { penAt, STROKE } from "./pen";
import { Plot } from "./plot";
import { Slice } from "./slice";
import { Stroke } from "./stroke";
import { Words } from "./words";

const TINT = 0.08;

export function Drawing({ drawn, frame }: { drawn: Drawn; frame: readonly Drawn[] }) {
  const { object, look, own: box, line } = drawn;
  const { shape } = object;
  if (hasOutline(shape)) {
    return <Outlined drawn={drawn} kind={shape.kind} isSolid={shape.solid} />;
  }
  switch (shape.kind) {
    case ObjectKind.Text:
      return <Words drawn={drawn} x={look.x} y={look.y} align={shape.align} />;
    case ObjectKind.Code:
      return <Words drawn={drawn} x={box.x - box.width / 2} y={look.y} align={Side.Left} />;
    case ObjectKind.Icon:
      return (
        <Grown drawn={drawn}>
          <IconDrawing drawn={drawn} size={shape.size} />
        </Grown>
      );
    case ObjectKind.Image:
      return (
        <Grown drawn={drawn}>
          <ImageDrawing name={look.text} box={box} />
        </Grown>
      );
    case ObjectKind.Line:
    case ObjectKind.Arrow:
      return (
        line && (
          <Stroke
            line={line}
            drawn={look.drawn}
            hasHead={shape.kind === ObjectKind.Arrow}
            isDashed={shape.dashed}
          />
        )
      );
    case ObjectKind.Bars:
    case ObjectKind.Pie:
    case ObjectKind.Table:
      return null;
    case ObjectKind.Bar:
      return <Bar shape={shape} look={look} box={box} />;
    case ObjectKind.Slice: {
      const center = frame[shape.chart.id]?.look ?? look;
      return <Slice shape={shape} look={look} center={center} />;
    }
    case ObjectKind.Plot:
      return <Plot shape={shape} box={box} drawn={look.drawn} />;
    case ObjectKind.Cell:
      return (
        <>
          <CellFrame box={box} isHeader={shape.bold} />
          <Words drawn={drawn} x={box.x} y={box.y} />
        </>
      );
    case ObjectKind.Circle:
      return <Outlined drawn={drawn} kind={ObjectKind.Ellipse} isSolid={shape.solid} />;
  }
}

type OutlinedProps = { drawn: Drawn; kind: OutlinedKind; isSolid: boolean };

function Outlined({ drawn, kind, isSolid }: OutlinedProps) {
  const { look, own: box } = drawn;
  const { edge, inside } = outlineOf(kind, box.width, box.height);
  const pen = { strokeWidth: STROKE, strokeLinejoin: "round", ...penAt(look.drawn) } as const;
  const y = box.y + labelShift(kind, box.height);
  return (
    <Grown drawn={drawn}>
      <g transform={`translate(${box.x} ${box.y})`} stroke="currentColor">
        <path
          d={edge}
          fill="currentColor"
          fillOpacity={(isSolid ? 1 : TINT) * look.drawn}
          {...pen}
        />
        {inside && (
          <path d={inside} fill="none" stroke={isSolid ? "var(--slide)" : undefined} {...pen} />
        )}
      </g>
      <Words drawn={drawn} x={box.x} y={y} fill={isSolid ? "var(--slide)" : undefined} />
    </Grown>
  );
}

function Grown({ drawn: { look, own }, children }: { drawn: Drawn; children: React.ReactNode }) {
  const { x, y } = own;
  const transform = `translate(${x} ${y}) scale(${look.grown}) translate(${-x} ${-y})`;
  return <g transform={look.grown < 1 ? transform : undefined}>{children}</g>;
}
