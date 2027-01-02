import {
  type Box,
  type Curve,
  type Drawn,
  type FigureObject,
  type Grip,
  type Guide,
  type Label,
  ObjectKind,
  seenIn,
  SLIDE_BOX,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  union,
} from "@present/figure";

import { slicePath } from "@/features/slide/slice-path";
import { turnOf } from "@/features/slide/turn";

import { ChartNumbers } from "./chart-numbers";
import { DOT, edges, grown, MARGIN, marginOf, THIN } from "./edges";
import { cornerOf, CORNERS, SIDES } from "./handles";
import { Corners, Handles } from "./object-handles";

type OverlayProps = {
  frame: readonly Drawn[];
  before: readonly Drawn[];
  selected: readonly FigureObject[];
  hovered: readonly FigureObject[];
  following: ReadonlySet<number>;
  joining: readonly number[];
  guides: readonly Guide[];
  numbers: readonly Label[];
  turning: Grip | null;
  area: Box | null;
  hasHandles: boolean;
  isDrawing: boolean;
  isPagePicked: boolean;
};

const LINE_HIT = 3;

export function Overlay({ frame, before, selected, hovered, following, ...shown }: OverlayProps) {
  const { joining, guides, numbers, turning, area, hasHandles, isDrawing, isPagePicked } = shown;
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
        {joined.map((drawn) => (
          <g key={drawn.object.id} transform={turnOf(drawn)}>
            <rect rx={0.6} strokeWidth={0.4} {...edges(drawn.own, MARGIN)} />
            {SIDES.map((side) => {
              const { x, y } = cornerOf(side, grown(drawn.own, MARGIN));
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
      {hasHandles && only && chosen.length === 1 && (
        <Handles drawn={only} frame={frame} turning={turning} />
      )}
      {hasHandles && chosen.length > 1 && (
        <Corners grips={CORNERS} around={around} margin={MARGIN * 1.6} />
      )}
      <ChartNumbers numbers={numbers} />
    </svg>
  );
}

function HitArea({ drawn, frame }: { drawn: Drawn; frame: readonly Drawn[] }) {
  const { object, own, line } = drawn;
  const { shape } = object;
  if (shape.kind === ObjectKind.Slice) {
    const center = frame[shape.chart.id]?.look ?? own;
    const path = slicePath(center, shape.radius, shape.from, shape.to);
    return <path data-object={object.id} d={path} strokeWidth={0} />;
  }
  if (line) {
    return (
      <path data-object={object.id} d={lineThrough(line)} fill="none" strokeWidth={LINE_HIT} />
    );
  }
  const margin = own.height === 0 ? MARGIN : 0;
  return (
    <rect
      data-object={object.id}
      transform={turnOf(drawn)}
      strokeWidth={0}
      {...edges(own, margin)}
    />
  );
}

function Outlines({ drawn, opacity }: { drawn: readonly Drawn[]; opacity: number }) {
  return (
    <g opacity={opacity}>
      {drawn.map((each) => {
        const { object, own, line } = each;
        return line ? (
          <path key={object.id} d={lineThrough(line)} />
        ) : (
          <rect
            key={object.id}
            rx={0.4}
            transform={turnOf(each)}
            {...edges(own, marginOf(object))}
          />
        );
      })}
    </g>
  );
}

function Path({ from, to }: { from: Drawn | undefined; to: Drawn }) {
  const { clips } = to.object;
  const isGliding = clips.some(({ change, duration }) => change.property === "x" && duration > 0);
  const [start, end] = [from?.own ?? to.own, to.own];
  if (!from || !isGliding || Math.hypot(end.x - start.x, end.y - start.y) < MARGIN) return null;
  return (
    <g opacity={0.8}>
      <rect rx={0.4} transform={turnOf(from)} {...edges(start, MARGIN)} />
      <path d={`M ${start.x} ${start.y} L ${end.x} ${end.y}`} />
    </g>
  );
}

function lineThrough({ ends: [start, end], pull }: Curve): string {
  return `M ${start.x} ${start.y} Q ${pull.x} ${pull.y} ${end.x} ${end.y}`;
}
