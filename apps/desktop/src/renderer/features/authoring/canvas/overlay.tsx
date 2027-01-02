import {
  type Box,
  type Curve,
  type Drawn,
  type FigureObject,
  type Grip,
  type Guide,
  knobsOf,
  type Label,
  ObjectKind,
  seenIn,
  SLIDE_BOX,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  union,
  valuesOf,
} from "@present/figure";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";
import { slicePath } from "@/features/slide/slice-path";

import { ChartNumbers } from "./chart-numbers";
import { cornerOf, CORNERS, gripsOf, type Handle, HandleKind, SIDES } from "./handles";

type OverlayProps = {
  frame: readonly Drawn[];
  before: readonly Drawn[];
  selected: readonly FigureObject[];
  hovered: readonly FigureObject[];
  following: ReadonlySet<number>;
  joining: readonly number[];
  guides: readonly Guide[];
  numbers: readonly Label[];
  area: Box | null;
  hasHandles: boolean;
  isDrawing: boolean;
  isPagePicked: boolean;
};

const LINE_HIT = 3;
const HANDLE = 1.05;
const LONG = HANDLE * 1.7;
const SHORT = HANDLE * 0.6;
const THIN = 0.12;
const MARGIN = 0.5;
const CHART_MARGIN = 2;
const CONNECT_AWAY = 3.5;
const DOT = 0.55;
const CURSORS: Record<string, string> = {
  "-1 -1": "nwse-resize",
  "1 1": "nwse-resize",
  "1 -1": "nesw-resize",
  "-1 1": "nesw-resize",
  "0 -1": "ns-resize",
  "0 1": "ns-resize",
  "-1 0": "ew-resize",
  "1 0": "ew-resize",
};

export function Overlay({ frame, before, selected, hovered, following, ...shown }: OverlayProps) {
  const { joining, guides, numbers, area, hasHandles, isDrawing, isPagePicked } = shown;
  const seen = seenIn(frame);
  const joined = seen.filter(({ object }) => joining.includes(object.id));
  const drawnOf = (objects: readonly FigureObject[]) =>
    objects.flatMap(({ id }) => seen.find(({ object }) => object.id === id) ?? []);
  const chosen = drawnOf(selected);
  const [only] = chosen;
  const isChosen = ({ object }: Drawn) => selected.some(({ id }) => id === object.id);
  const others = seen.filter((each) => following.has(each.object.id) && !isChosen(each));
  const gone = frame.filter((each) => isChosen(each) && !chosen.includes(each));
  const around = union(chosen.map(({ box }) => box));

  return (
    <svg
      viewBox={`0 0 ${SLIDE_WIDTH} ${SLIDE_HEIGHT}`}
      className="absolute inset-0 size-full overflow-visible"
    >
      <g
        fill="transparent"
        stroke="transparent"
        className={isDrawing ? "cursor-crosshair" : "cursor-move"}
      >
        {seen.map((drawn) => (
          <HitArea key={drawn.object.id} drawn={drawn} frame={frame} />
        ))}
      </g>
      <g fill="none" stroke="var(--select)" strokeWidth={THIN * 1.5} pointerEvents="none">
        {isPagePicked && <rect rx={0.6} strokeWidth={0.4} {...edges(SLIDE_BOX)} />}
        <Outlines drawn={drawnOf(hovered)} opacity={0.6} />
        <Outlines drawn={chosen} opacity={chosen.length > 1 ? 0.45 : 1} />
        {chosen.length > 1 && <rect rx={0.4} {...edges(around, MARGIN * 1.6)} />}
        <g strokeDasharray="0.8 0.6">
          <Outlines drawn={others} opacity={0.8} />
          <Outlines drawn={gone} opacity={0.8} />
          {chosen.map((each) => (
            <Path key={each.object.id} from={before[each.object.id]} to={each} />
          ))}
        </g>
        {joined.map(({ object, box }) => (
          <g key={object.id}>
            <rect rx={0.6} strokeWidth={0.4} {...edges(box, MARGIN)} />
            {SIDES.map((side) => {
              const { x, y } = cornerOf(side, grown(box, MARGIN));
              return (
                <circle key={`${side.x} ${side.y}`} cx={x} cy={y} r={DOT} fill="var(--select)" />
              );
            })}
          </g>
        ))}
        {area && <rect {...edges(area)} fill="var(--select)" fillOpacity={0.12} />}
      </g>
      <g stroke="var(--guide)" strokeWidth={THIN} pointerEvents="none">
        {guides.map(({ axis, at, from, to }, index) =>
          axis === "x" ? (
            <line key={index} x1={at} x2={at} y1={from} y2={to} />
          ) : (
            <line key={index} x1={from} x2={to} y1={at} y2={at} />
          ),
        )}
      </g>
      {hasHandles && only && chosen.length === 1 && <Handles drawn={only} frame={frame} />}
      {hasHandles && chosen.length > 1 && (
        <Corners grips={CORNERS} around={around} margin={MARGIN * 1.6} />
      )}
      <ChartNumbers numbers={numbers} />
    </svg>
  );
}

function HitArea({ drawn, frame }: { drawn: Drawn; frame: readonly Drawn[] }) {
  const { object, box, line } = drawn;
  const { shape } = object;
  if (shape.kind === ObjectKind.Slice) {
    const center = frame[shape.chart.id]?.look ?? box;
    const path = slicePath(center, shape.radius, shape.from, shape.to);
    return <path data-object={object.id} d={path} strokeWidth={0} />;
  }
  if (line) {
    return (
      <path data-object={object.id} d={lineThrough(line)} fill="none" strokeWidth={LINE_HIT} />
    );
  }
  const margin = box.height === 0 ? MARGIN : 0;
  return <rect data-object={object.id} strokeWidth={0} {...edges(box, margin)} />;
}

function Outlines({ drawn, opacity }: { drawn: readonly Drawn[]; opacity: number }) {
  return (
    <g opacity={opacity}>
      {drawn.map((each) => {
        const { object, box, line } = each;
        return line ? (
          <path key={object.id} d={lineThrough(line)} />
        ) : (
          <rect key={object.id} rx={0.4} {...edges(box, marginOf(object))} />
        );
      })}
    </g>
  );
}

function Path({ from, to }: { from: Drawn | undefined; to: Drawn }) {
  const { clips } = to.object;
  const isGliding = clips.some(({ change, duration }) => change.property === "x" && duration > 0);
  const [start, end] = [from?.box, to.box];
  if (!start || !isGliding || Math.hypot(end.x - start.x, end.y - start.y) < MARGIN) return null;
  return (
    <g opacity={0.8}>
      <rect rx={0.4} {...edges(start, MARGIN)} />
      <path d={`M ${start.x} ${start.y} L ${end.x} ${end.y}`} />
    </g>
  );
}

function Handles({ drawn, frame }: { drawn: Drawn; frame: readonly Drawn[] }) {
  const { object, box, line } = drawn;
  if (line) {
    const [start, end] = line.ends;
    return (
      <Knobs>
        <Knob handle={{ kind: HandleKind.End, end: 0 }} {...start} />
        <Knob handle={{ kind: HandleKind.End, end: 1 }} {...end} />
        <Knob handle={{ kind: HandleKind.Bend }} {...line.middle} isSmall />
      </Knobs>
    );
  }
  return (
    <>
      <Corners grips={gripsOf(object)} around={box} margin={marginOf(object)} />
      <Knobs>
        {knobsOf(object, frame).map(({ x, y, index }) => (
          <Knob key={index} handle={{ kind: HandleKind.Value, index }} x={x} y={y} />
        ))}
      </Knobs>
      {!("chart" in object.shape) && <ConnectDots box={box} />}
    </>
  );
}

function ConnectDots({ box }: { box: Box }) {
  const t = useTranslations("Authoring.canvas");
  return SIDES.map((side) => {
    const { x, y } = cornerOf(side, grown(box, CONNECT_AWAY));
    return (
      <Hint key={`${side.x} ${side.y}`} label={t("connectDot")}>
        <circle
          data-handle={JSON.stringify({ kind: HandleKind.Connect, side } satisfies Handle)}
          cx={x}
          cy={y}
          r={DOT}
          fill="var(--select)"
          stroke="transparent"
          strokeWidth={DOT}
          className="cursor-crosshair opacity-60 hover:opacity-100"
        />
      </Hint>
    );
  });
}

type CornersProps = { grips: readonly Grip[]; around: Box; margin: number };

function Corners({ grips, around, margin }: CornersProps) {
  const frame = grown(around, margin);
  return (
    <Knobs>
      {grips.map((grip) => (
        <Corner key={`${grip.x} ${grip.y}`} grip={grip} {...cornerOf(grip, frame)} />
      ))}
    </Knobs>
  );
}

function Knobs({ children }: { children: React.ReactNode }) {
  return (
    <g fill="white" stroke="var(--select)" strokeWidth={THIN * 1.5}>
      {children}
    </g>
  );
}

function Corner({ grip, x, y }: { grip: Grip; x: number; y: number }) {
  const width = grip.x === 0 ? LONG : grip.y === 0 ? SHORT : HANDLE;
  const height = grip.y === 0 ? LONG : grip.x === 0 ? SHORT : HANDLE;
  return (
    <rect
      data-handle={JSON.stringify({ kind: HandleKind.Corner, grip } satisfies Handle)}
      rx={0.25}
      style={{ cursor: CURSORS[`${grip.x} ${grip.y}`] }}
      {...edges({ x, y, width, height })}
    />
  );
}

type KnobProps = { handle: Handle; x: number; y: number; isSmall?: boolean };

function Knob({ handle, x, y, isSmall = false }: KnobProps) {
  return (
    <circle
      data-handle={JSON.stringify(handle)}
      cx={x}
      cy={y}
      r={isSmall ? HANDLE * 0.45 : HANDLE * 0.62}
      className="cursor-crosshair"
    />
  );
}

function lineThrough({ ends: [start, end], pull }: Curve): string {
  return `M ${start.x} ${start.y} Q ${pull.x} ${pull.y} ${end.x} ${end.y}`;
}

function marginOf(object: FigureObject): number {
  return valuesOf(object) ? CHART_MARGIN : MARGIN;
}

function grown(box: Box, by: number): Box {
  return { ...box, width: box.width + by * 2, height: box.height + by * 2 };
}

function edges(box: Box, margin = 0) {
  const { x, y, width, height } = grown(box, margin);
  return { x: x - width / 2, y: y - height / 2, width, height };
}
