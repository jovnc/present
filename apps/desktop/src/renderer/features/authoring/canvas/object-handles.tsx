import {
  type Box,
  type Drawn,
  type Grip,
  knobsOf,
  onSlide,
  type Point,
  rotationOf,
  turned,
  withinTurn,
} from "@present/figure";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";
import { turnOf } from "@/features/slide/turn";

import { ChartNumbers } from "./chart-numbers";
import { DOT, edges, grown, marginOf, THIN } from "./edges";
import { cornerOf, gripsOf, type Handle, HandleKind, isOnSlide, SIDES } from "./handles";

const HANDLE = 1.05;
const LONG = HANDLE * 1.7;
const SHORT = HANDLE * 0.6;
const CONNECT_AWAY = 3.5;
const TURN_AWAY = 6.5;
const TURN_INSIDE = -3;
const TURN_LABEL_AWAY = 9.5;
const TOP: Grip = { x: 0, y: -1 };
const TURN_SIDES: readonly Grip[] = [TOP, { x: 0, y: 1 }, { x: 1, y: 0 }, { x: -1, y: 0 }];
const CURSORS = ["ns-resize", "nesw-resize", "ew-resize", "nwse-resize"];

type HandlesProps = { drawn: Drawn; frame: readonly Drawn[]; turning: Grip | null };

export function Handles({ drawn, frame, turning }: HandlesProps) {
  const { object, own, line } = drawn;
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
      <g transform={turnOf(drawn)}>
        <Corners
          grips={gripsOf(object)}
          around={own}
          margin={marginOf(object)}
          rotation={rotationOf(object.shape)}
        />
        {!("chart" in object.shape) && <ConnectDots box={own} />}
      </g>
      <Knobs>
        {knobsOf(object, frame).map(({ x, y, index }) => (
          <Knob key={index} handle={{ kind: HandleKind.Value, index }} x={x} y={y} />
        ))}
      </Knobs>
      {"rotation" in object.shape && <TurnHandle drawn={drawn} turning={turning} />}
    </>
  );
}

function TurnHandle({ drawn, turning }: { drawn: Drawn; turning: Grip | null }) {
  const t = useTranslations("Authoring");
  const { object, own } = drawn;
  const rotation = rotationOf(object.shape);
  const placeAt = (side: Grip, away: number): Point =>
    turned(cornerOf(side, grown(own, away)), own, rotation);
  const side = turning ?? TURN_SIDES.find((each) => isOnSlide(placeAt(each, TURN_AWAY)));
  const handle: Handle = { kind: HandleKind.Turn, side: side ?? TOP };
  const { x, y } = placeAt(handle.side, side ? TURN_AWAY : TURN_INSIDE);
  const text = t("format.degrees", { value: withinTurn(rotation) });
  return (
    <>
      <Knobs>
        <Hint label={t("canvas.turn")}>
          <circle
            data-handle={JSON.stringify(handle)}
            cx={x}
            cy={y}
            r={HANDLE * 0.75}
            className="cursor-grab"
          />
        </Hint>
      </Knobs>
      {turning && (
        <ChartNumbers numbers={[{ ...onSlide(placeAt(turning, TURN_LABEL_AWAY)), text }]} />
      )}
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

type CornersProps = { grips: readonly Grip[]; around: Box; margin: number; rotation?: number };

export function Corners({ grips, around, margin, rotation = 0 }: CornersProps) {
  const frame = grown(around, margin);
  return (
    <Knobs>
      {grips.map((grip) => (
        <Corner
          key={`${grip.x} ${grip.y}`}
          grip={grip}
          cursor={cursorOf(grip, rotation)}
          {...cornerOf(grip, frame)}
        />
      ))}
    </Knobs>
  );
}

function Knobs({ children }: { children: ReactNode }) {
  return (
    <g fill="white" stroke="var(--select)" strokeWidth={THIN * 1.5}>
      {children}
    </g>
  );
}

type CornerProps = Point & { grip: Grip; cursor: string | undefined };

function Corner({ grip, cursor, x, y }: CornerProps) {
  const width = grip.x === 0 ? LONG : grip.y === 0 ? SHORT : HANDLE;
  const height = grip.y === 0 ? LONG : grip.x === 0 ? SHORT : HANDLE;
  return (
    <rect
      data-handle={JSON.stringify({ kind: HandleKind.Corner, grip } satisfies Handle)}
      rx={0.25}
      style={{ cursor }}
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

function cursorOf({ x, y }: Grip, rotation: number): string | undefined {
  const fromTop = (Math.atan2(x, -y) * 180) / Math.PI;
  return CURSORS[Math.round(withinTurn(fromTop + rotation) / 45) % CURSORS.length];
}
