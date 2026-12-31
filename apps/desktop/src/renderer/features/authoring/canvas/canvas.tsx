import {
  addObject,
  type Drawn,
  type Figure,
  type FigureObject,
  frameAt,
  hasTypedWords,
  haveSame,
  isOnlyWords,
  type Moment,
  type NewObject,
  ObjectKind,
  type Point,
  SLIDE_WIDTH,
  takesTyping,
  unitsAround,
  wholeOf,
} from "@present/figure";
import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslations } from "use-intl";

import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { isMac } from "@/features/commands/keys";
import { cn } from "@/lib/utils";

import { Slide } from "../drawing/slide";
import { unitOf } from "../model/selection";
import type { Result } from "../model/use-actions";
import type { SelectionState } from "../model/use-selection";
import { rowAt } from "./chart-knobs";
import { type Handle, HandleKind } from "./handles";
import { Overlay } from "./overlay";
import { onGrid } from "./places";
import { TextBox } from "./text-box";
import { GestureKind, MoveMode, useGestures } from "./use-gestures";

type CanvasProps = {
  figure: Figure;
  moment: Moment;
  isPlaying: boolean;
  isEnabled: boolean;
  selection: SelectionState;
  editing: FigureObject | undefined;
  isEditingNew: boolean;
  carried: NewObject | null;
  armed: NewObject | null;
  menu: ReactNode;
  onPress: () => void;
  onBegin: () => void;
  onRefuse: (text: string | null) => void;
  onPreview: (preview: Figure | null) => void;
  onFinish: (result: Result) => void;
  onAdd: (made: NewObject, at: Point) => void;
  onDrawn: () => void;
  onOpenData: (row: number) => void;
  onEdit: (object: FigureObject) => void;
  onType: (text: string | null) => void;
  onEdited: (text: string | null) => void;
};

type Press = { object: FigureObject | undefined; handle: Handle | null; isAdding: boolean };

type Incoming = { at: Point; figure: Figure | null };

const NOTHING: readonly FigureObject[] = [];

export function Canvas({
  figure,
  moment,
  selection,
  editing,
  carried,
  armed,
  ...props
}: CanvasProps) {
  const t = useTranslations("Authoring");
  const { isPlaying, isEnabled, onPreview } = props;
  const { selected, play, select, toggle } = selection;
  const { step } = moment;
  const slide = useRef<HTMLDivElement>(null);
  const pressed = useRef<Press>(null);
  const swept = useRef<readonly FigureObject[]>([]);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [incoming, setIncoming] = useState<Incoming | null>(null);

  const gestures = useGestures({
    figure,
    moment,
    onBegin: props.onBegin,
    onRefuse: props.onRefuse,
    onFinish: props.onFinish,
    onArea: (touched) => {
      const units = touched.flatMap((object) => unitOf(figure, object));
      select([...new Set([...swept.current, ...units])]);
    },
  });
  const { preview, isActive } = gestures;
  useEffect(() => onPreview(preview), [onPreview, preview]);

  const shown = preview ?? incoming?.figure ?? figure;
  const frame = frameAt(shown, moment);
  const isResting = isEnabled && !isPlaying && !incoming;
  const isHovering = hoveredId !== null && isResting && !isActive && !armed;
  const hovered = isHovering ? figure.objects[hoveredId] : undefined;
  const edited = editing && frame[editing.id];
  const isOutlined = !isPlaying && !(edited && isOnlyWords(edited.object));
  const rested = moment.seconds === Infinity ? frame : frameAt(shown, { step, seconds: Infinity });
  const isInPlace = selected.every(({ id }) => haveSameBox(frame[id], rested[id]));

  const pointOf = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
    const { left, top, width } = slide.current!.getBoundingClientRect();
    const scale = SLIDE_WIDTH / width;
    return { x: (clientX - left) * scale, y: (clientY - top) * scale };
  };

  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (isMac && event.ctrlKey) || !isEnabled) return;
    props.onPress();
    event.currentTarget.setPointerCapture(event.pointerId);
    const at = pointOf(event);
    if (armed) return gestures.start({ kind: GestureKind.Draw, made: armed }, at);
    const handle = handleOf(event.target);
    const id = objectIdOf(event.target);
    const object = id === null ? undefined : figure.objects[id];
    const isAdding = event.shiftKey || (isMac ? event.metaKey : event.ctrlKey);
    pressed.current = { object, handle, isAdding };
    if (handle) return gestures.start({ kind: GestureKind.Handle, handle }, at, selected);
    if (!object) {
      swept.current = isAdding ? selected : [];
      select(swept.current);
      return gestures.start({ kind: GestureKind.Area }, at);
    }
    const unit = unitOf(figure, object);
    if (isAdding) return toggle(unit);
    const own = unit.length > 1 ? MoveMode.Alone : MoveMode.Copy;
    const mode = event.altKey ? own : MoveMode.Together;
    const isChosen = selected.includes(object) || selected.includes(wholeOf(object));
    const picked = mode === MoveMode.Alone ? [wholeOf(object)] : isChosen ? selected : unit;
    select(picked);
    return gestures.start({ kind: GestureKind.Move, mode }, at, picked);
  };

  const release = (event: PointerEvent) => {
    const { altKey } = event;
    const gesture = gestures.release();
    if (!gesture) return;
    if (armed) {
      if (gesture.hasMoved) props.onDrawn();
      else props.onAdd(armed, onGrid(pointOf(event), 1));
      return;
    }
    const { object, isAdding } = pressed.current ?? {};
    if (gesture.hasMoved || isAdding || altKey || !object) return;
    const unit = unitOf(figure, object);
    if (selected.length > unit.length) select(unit);
  };

  const goIn = (event: MouseEvent) => {
    if (!isEnabled || !pressed.current) return;
    const { object, handle } = pressed.current;
    if (handle) {
      if (handle.kind === HandleKind.Value) props.onOpenData(handle.index);
      return;
    }
    if (!object) {
      props.onAdd({ kind: ObjectKind.Text, contents: t("newText") }, onGrid(pointOf(event), 1));
      return;
    }
    const units = unitsAround(figure, object);
    const now = units.findIndex((unit) => haveSame(unit, selected));
    const next = units[now + 1];
    if (next) select(next);
    const row = rowAt(object, frame, pointOf(event));
    if (row !== null) {
      props.onOpenData(row);
      return;
    }
    const isInnermost = !next || "chart" in object.shape;
    if (isInnermost && takesTyping(object)) props.onEdit(object);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger
        role="application"
        aria-label={t("canvas.slide")}
        tabIndex={-1}
        className={cn(
          "relative min-h-0 flex-1 touch-none overflow-clip bg-canvas p-6 outline-none",
          armed && "cursor-crosshair",
        )}
        onPointerDown={press}
        onPointerMove={(event) => {
          gestures.move(pointOf(event), event.shiftKey);
          if (event.buttons === 0) setHoveredId(objectIdOf(event.target));
        }}
        onPointerUp={release}
        onPointerCancel={gestures.cancel}
        onPointerLeave={() => setHoveredId(null)}
        onDoubleClick={goIn}
        onContextMenu={(event) => {
          if (!isEnabled || incoming) {
            event.preventBaseUIHandler();
            return;
          }
          if (isPlaying) props.onPress();
          const id = objectIdOf(event.target);
          const object = id === null ? undefined : figure.objects[id];
          if (!object) select([]);
          else if (!selected.includes(object)) select(unitOf(figure, object));
          else if (play) select(selected);
        }}
        onKeyDownCapture={(event) => {
          if (event.key === "Escape") gestures.cancel();
          if (!isActive) return;
          event.preventDefault();
          event.stopPropagation();
        }}
        onDragOver={(event) => {
          if (!carried || !isEnabled) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          const at = onGrid(pointOf(event), 1);
          if (at.x === incoming?.at.x && at.y === incoming.at.y) return;
          const addition = addObject(figure, carried, step, at);
          setIncoming({ at, figure: addition?.figure ?? null });
        }}
        onDragLeave={({ currentTarget, relatedTarget }) => {
          const isInside = relatedTarget instanceof Node && currentTarget.contains(relatedTarget);
          if (!isInside) setIncoming(null);
        }}
        onDrop={(event) => {
          if (!carried || !isEnabled) return;
          event.preventDefault();
          setIncoming(null);
          props.onAdd(carried, onGrid(pointOf(event), 1));
        }}
      >
        <div className="[container-type:size] grid size-full place-items-center">
          <div
            ref={slide}
            className="[container-type:inline-size] relative aspect-video w-[min(100cqw,calc(100cqh*16/9))]"
          >
            <div
              className={cn(
                "overflow-hidden rounded-md shadow-md ring-1 ring-foreground/10 transition-opacity",
                !isEnabled &&
                  "opacity-50 delay-500 group-has-[.cm-tooltip-autocomplete]/editor:opacity-100",
              )}
            >
              <Slide
                frame={
                  edited && hasTypedWords(edited.object)
                    ? frame.map((each) => (each === edited ? wordless(each) : each))
                    : frame
                }
              />
            </div>
            {isEnabled && !incoming && (
              <Overlay
                frame={frame}
                before={isPlaying ? frame : frameAt(shown, { step, seconds: 0 })}
                selected={isOutlined ? (gestures.picked ?? selected) : NOTHING}
                hovered={hovered && !selected.includes(hovered) ? unitOf(figure, hovered) : []}
                following={gestures.following}
                joining={gestures.joining}
                guides={gestures.guides}
                numbers={gestures.numbers}
                area={gestures.area}
                hasHandles={isInPlace && !armed && gestures.joining.length === 0}
                isDrawing={armed !== null}
              />
            )}
            {edited && (
              <TextBox
                key={edited.object.id}
                drawn={edited}
                isNew={props.isEditingNew}
                onType={props.onType}
                onFinish={props.onEdited}
              />
            )}
            {isEnabled && figure.objects.length === 0 && !incoming && (
              <p className="pointer-events-none absolute inset-0 grid place-items-center text-muted-foreground">
                {t("canvas.empty")}
              </p>
            )}
          </div>
        </div>
      </ContextMenuTrigger>
      {props.menu}
    </ContextMenu>
  );
}

function objectIdOf(target: EventTarget): number | null {
  const id = target instanceof Element ? target.getAttribute("data-object") : null;
  return id === null ? null : Number(id);
}

function handleOf(target: EventTarget): Handle | null {
  const text = target instanceof SVGElement ? target.dataset["handle"] : undefined;
  const handle: unknown = text === undefined ? null : JSON.parse(text);
  return isHandle(handle) ? handle : null;
}

function isHandle(value: unknown): value is Handle {
  return typeof value === "object" && value !== null && "kind" in value;
}

function haveSameBox(one: Drawn | undefined, other: Drawn | undefined): boolean {
  return JSON.stringify(one?.box) === JSON.stringify(other?.box);
}

function wordless(drawn: Drawn) {
  return { ...drawn, look: { ...drawn.look, text: "" }, blends: {} };
}
