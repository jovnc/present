import {
  CODE_LINE_HEIGHT,
  type Drawn,
  type FigureObject,
  fitWords,
  isOnlyWords,
  labelShift,
  LINE_HEIGHT,
  ObjectKind,
  roomIn,
  rotationOf,
  Side,
  SLIDE_HEIGHT,
  turned,
  wholeOf,
} from "@present/figure";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { colorOf } from "@/features/slide/colors";
import { fontOf, measureText } from "@/features/slide/measure-text";
import { cn } from "@/lib/utils";

import { useCommands } from "../model/hooks/use-commands";

const DELETING = ["Backspace", "Delete"];
const ABOVE = 2.5;
const SHIFTS = { [Side.Left]: "0", [Side.Right]: "-100%" } as const;

type TextBoxProps = {
  drawn: Drawn;
  isNew: boolean;
  onType: (text: string | null) => void;
  onFinish: (text: string | null, next?: FigureObject) => void;
};

export function TextBox({ drawn, isNew, onType, onFinish }: TextBoxProps) {
  const t = useTranslations("Authoring.canvas");
  const { onClick: remove } = useCommands()("delete");
  const isDone = useRef(false);
  const { object, look, own } = drawn;
  const { shape } = object;
  const isValue = "value" in shape;
  const [written] = useState(isValue ? String(shape.value) : look.text);
  const [text, setText] = useState(written);
  const isDraggable = isNew && text === written;
  const room = roomIn(shape);
  const { size } = fitWords(shape, text, measureText);
  const isCode = shape.kind === ObjectKind.Code;
  const align = shape.kind === ObjectKind.Text ? shape.align : null;
  const isBar = shape.kind === ObjectKind.Bar;
  const y = isBar ? own.y - own.height / 2 - ABOVE : own.y + labelShift(shape.kind, own.height);
  const rotation = rotationOf(shape);
  const place = align ? { x: look.x, y } : turned({ x: own.x, y }, own, rotation);
  const isSolid = "solid" in shape && shape.solid;
  const changedIn = (words: string) => (words === written ? null : words);
  const finish = (next?: FigureObject) => {
    if (isDone.current) return;
    isDone.current = true;
    onFinish(changedIn(text), next);
  };

  return (
    <textarea
      ref={focusAll}
      defaultValue={written}
      data-written={written}
      data-object={isDraggable ? object.id : undefined}
      aria-label={t("editText")}
      spellCheck={!isCode}
      onChange={({ target }) => {
        setText(target.value);
        onType(changedIn(target.value));
      }}
      onBlur={() => finish()}
      onPointerDown={(event) => {
        if (!isDraggable) event.stopPropagation();
      }}
      onMouseDown={(event) => {
        if (isDraggable) event.preventDefault();
      }}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Tab" && shape.kind === ObjectKind.Cell) {
          event.preventDefault();
          finish(cellBeside(object, event.shiftKey ? -1 : 1));
          return;
        }
        const isEnter = event.key === "Enter" && !event.shiftKey;
        const isEnd = isEnter && (!isCode || event.metaKey || event.ctrlKey);
        const isCleared = text === "" && (written === "" || isOnlyWords(object));
        const isDelete = isCleared && DELETING.includes(event.key) && !event.repeat;
        if (!isEnd && !isDelete && event.key !== "Escape") return;
        event.preventDefault();
        finish();
        if (isDelete && written === "") remove?.();
      }}
      style={{
        left: `${place.x}%`,
        top: `${(place.y / SLIDE_HEIGHT) * 100}%`,
        translate: `${align ? SHIFTS[align] : "-50%"} -50%`,
        rotate: `${rotation}deg`,
        width: room ? `${room.width}cqw` : undefined,
        fontSize: `${size}cqw`,
        ...fontOf(shape),
        lineHeight: isCode ? CODE_LINE_HEIGHT : LINE_HEIGHT,
        color: isSolid ? "var(--slide)" : isValue ? "var(--slide-ink)" : colorOf(drawn),
      }}
      className={cn(
        "absolute z-20 field-sizing-content min-w-[2ch] resize-none overflow-hidden rounded-sm bg-transparent",
        room
          ? "whitespace-pre-wrap outline-none"
          : "whitespace-pre outline-2 outline-offset-4 outline-select",
        isDraggable && "cursor-move",
        isValue && "bg-slide/85",
        isCode || align === Side.Left ? "text-left" : align ? "text-right" : "text-center",
      )}
    />
  );
}

function cellBeside(cell: FigureObject, by: 1 | -1): FigureObject | undefined {
  const { parts } = wholeOf(cell);
  return parts[parts.indexOf(cell) + by];
}

function focusAll(area: HTMLTextAreaElement | null) {
  area?.focus();
  area?.select();
}
