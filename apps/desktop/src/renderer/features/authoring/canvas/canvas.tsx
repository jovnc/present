import {
  type Drawn,
  type Figure,
  type FigureObject,
  frameAt,
  haveSame,
  isOnlyWords,
  type NewObject,
  ObjectKind,
  onGrid,
  type Point,
  rowAt,
  SLIDE_WIDTH,
  takesTyping,
  type Together,
  unitsAround,
  wholeOf,
} from "@present/figure";
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { isMac } from "@/features/commands/keys";
import type { Transport } from "@/features/slide/hooks/use-transport";
import type { PageLayerProps } from "@/features/slide/pages/page-layer";
import { cn } from "@/lib/utils";

import type { Refusal, Result } from "../model/hooks/use-outcomes";
import type { SelectionState } from "../model/hooks/use-selection";
import { unitOf } from "../model/selection";
import { type Handle, HandleKind, handleOf, heldIn, isOnSlide, objectIdOf } from "./handles";
import { useClickSpot } from "./hooks/use-click-spot";
import { GestureKind, MoveMode, useGestures } from "./hooks/use-gestures";
import { useIncoming } from "./hooks/use-incoming";
import { type PageProps, usePageScroll } from "./hooks/use-page-scroll";
import { Overlay } from "./overlay";
import { Surface } from "./surface";
import { TextBox } from "./text-box";

type CanvasProps = PageProps & {
  figure: Figure;
  transport: Transport;
  page: PageLayerProps;
  isEnabled: boolean;
  selection: SelectionState;
  editing: FigureObject | undefined;
  isEditingNew: boolean;
  carried: NewObject | null;
  armed: NewObject | null;
  menu: ReactNode;
  onPress: () => void;
  onSelect: () => void;
  onBegin: () => void;
  onRefuse: (reason: Refusal | null, together?: Together | null) => void;
  onPreview: (preview: Figure | null) => void;
  onFinish: (result: Result) => void;
  onAdd: (made: NewObject, at: Point) => void;
  onDrawn: () => void;
  onOpenData: (row: number) => void;
  onEdit: (object: FigureObject) => void;
  onType: (text: string | null) => void;
  onEdited: (text: string | null, next?: FigureObject) => void;
};

type Press = {
  at: Point;
  object: FigureObject | undefined;
  handle: Handle | null;
  isAdding: boolean;
  wasSelected: boolean;
};

const NOTHING: readonly FigureObject[] = [];

export function Canvas({
  figure,
  transport,
  page,
  selection,
  editing,
  carried,
  armed,
  ...props
}: CanvasProps) {
  const t = useTranslations("Authoring");
  const { isEnabled, onPreview } = props;
  const { moment, isPlaying } = transport;
  const { selected, play, showing, page: pickedPage, select, pickPage, toggle } = selection;
  const { step } = moment;
  const slide = useRef<HTMLDivElement>(null);
  const pressed = useRef<Press>(null);
  const swept = useRef<readonly FigureObject[]>([]);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const { clickSpot, remember, pointFor } = useClickSpot();
  const hasPage = Boolean(page.frames[page.cue.step]?.page);

  const pointOf = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
    const { left, top, width } = slide.current!.getBoundingClientRect();
    const scale = SLIDE_WIDTH / width;
    return { x: (clientX - left) * scale, y: (clientY - top) * scale };
  };

  const { incoming, dropHandlers } = useIncoming({ ...props, figure, step, carried, pointOf });
  const gestures = useGestures({
    ...props,
    figure,
    moment,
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

  usePageScroll(slide, { ...props, figure, transport, selection, page });

  const objectAt = (target: EventTarget) => figure.objects[objectIdOf(target) ?? -1];

  const pickBehind = (at: Point): boolean => {
    if (!showing || !isOnSlide(at)) {
      select([]);
      return false;
    }
    pickPage(showing.page);
    return true;
  };

  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (isMac && event.ctrlKey) || !isEnabled) return;
    props.onPress();
    event.currentTarget.setPointerCapture(event.pointerId);
    const at = pointOf(event);
    if (armed) return gestures.start({ kind: GestureKind.Draw, made: armed }, at);
    const handle = handleOf(event.target);
    const object = objectAt(event.target);
    const isAdding = event.shiftKey || (isMac ? event.metaKey : event.ctrlKey);
    const wasSelected =
      object !== undefined && (selected.includes(object) || selected.includes(wholeOf(object)));
    pressed.current = { at: pointFor(event.target, at), object, handle, isAdding, wasSelected };
    if (handle)
      return gestures.start({ kind: GestureKind.Handle, handle }, at, heldIn(frame, selected));
    if (!object) {
      swept.current = isAdding ? selected : [];
      if (!pickedPage) select(swept.current);
      return gestures.start({ kind: GestureKind.Area }, at);
    }
    const unit = unitOf(figure, object);
    if (isAdding) {
      if (!wasSelected) props.onSelect();
      return toggle(unit);
    }
    const own = unit.length > 1 ? MoveMode.Alone : MoveMode.Copy;
    const mode = event.altKey ? own : MoveMode.Together;
    const picked = mode === MoveMode.Alone ? [wholeOf(object)] : wasSelected ? selected : unit;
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
    const { object, handle, isAdding, wasSelected } = pressed.current ?? {};
    const isMovingSelected = gesture.hasMoved && wasSelected;
    if (!handle && selected.length > 0 && !isMovingSelected) props.onSelect();
    if (gesture.hasMoved || isAdding || altKey || !pressed.current) return;
    const { at } = pressed.current;
    if (handle || (!object && !pickBehind(at))) return;
    remember({ object, at, left: event.clientX, top: event.clientY });
    if (!object) {
      props.onSelect();
      return;
    }
    const unit = unitOf(figure, object);
    if (selected.length > unit.length) select(unit);
  };

  const goIn = () => {
    if (!isEnabled || !pressed.current) return;
    const { at, object, handle } = pressed.current;
    remember(null);
    if (handle) {
      if (handle.kind === HandleKind.Value) props.onOpenData(handle.index);
      return;
    }
    if (!object) {
      props.onAdd({ kind: ObjectKind.Text, contents: t("newText") }, onGrid(at, 1));
      return;
    }
    if (takesTyping(object) && !("chart" in object.shape)) {
      select([object]);
      props.onEdit(object);
      return;
    }
    const units = unitsAround(figure, object);
    const now = units.findIndex((unit) => haveSame(unit, selected));
    const next = units[now + 1];
    if (next) select(next);
    const row = rowAt(object, frame, at);
    if (row !== null) props.onOpenData(row);
    else if (takesTyping(object)) props.onEdit(object);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger
        role="application"
        aria-label={t("canvas.slide")}
        data-see-through={hasPage || undefined}
        tabIndex={-1}
        className={cn(
          "relative min-h-0 flex-1 touch-none overflow-clip bg-canvas p-6 outline-none data-see-through:bg-transparent",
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
          const object = objectAt(event.target);
          if (!object) pickBehind(pointOf(event));
          else if (!selected.includes(object)) select(unitOf(figure, object));
          else if (play) select(selected);
        }}
        onKeyDownCapture={(event) => {
          if (event.key === "Escape") gestures.cancel();
          if (!isActive) return;
          event.preventDefault();
          event.stopPropagation();
        }}
        {...dropHandlers}
      >
        {clickSpot}
        <div className="[container-type:size] grid size-full place-items-center">
          <div
            ref={slide}
            className="[container-type:inline-size] relative aspect-video w-[min(100cqw,calc(100cqh*16/9))]"
          >
            <Surface
              page={page}
              hasPage={hasPage}
              isEnabled={isEnabled}
              frame={frame}
              edited={edited}
            />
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
                turning={gestures.turning}
                area={gestures.area}
                hasHandles={isInPlace && !armed && gestures.joining.length === 0}
                isDrawing={armed !== null}
                isPagePicked={pickedPage !== null && !isPlaying}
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
            {isEnabled && figure.objects.length === 0 && !hasPage && !incoming && (
              <p className="pointer-events-none absolute inset-0 grid place-items-center px-[10cqw] text-center text-balance text-muted-foreground">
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

function haveSameBox(one: Drawn | undefined, other: Drawn | undefined): boolean {
  return JSON.stringify(one?.box) === JSON.stringify(other?.box);
}
