import { type FigureObject, type Point, takesTyping } from "@present/figure";
import { useEffect, useEffectEvent, useRef } from "react";
import { flushSync } from "react-dom";

import { type CommandName, commandWith } from "@/features/commands/commands";
import { keysOf } from "@/features/commands/keys";
import { useSettings } from "@/features/settings/hooks/use-settings";
import type { Transport } from "@/features/slide/hooks/use-transport";

import type { Actions } from "../model/hooks/use-actions";
import type { Arming } from "../model/hooks/use-arming";
import type { Handlers } from "../model/hooks/use-commands";
import type { PlayActions } from "../model/hooks/use-play-actions";
import type { SelectionState } from "../model/hooks/use-selection";
import { canCut } from "../model/selection";

type ShortcutsOptions = {
  isEnabled: boolean;
  transport: Transport;
  handlers: Handlers;
  selection: SelectionState;
  arming: Arming;
  actions: Actions;
  playActions: PlayActions;
  onEdit: (object: FigureObject) => void;
};

const NUDGE = 0.5;
const BIG_NUDGE = 5;
const WAIT = 0.1;
const BIG_WAIT = 0.5;
const REPEATING: readonly CommandName[] = ["goBack", "goForward", "zoomIn", "zoomOut"];
const WHILE_PLAYING: readonly CommandName[] = ["playOrPause", "present", "presentFromStep"];
const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const PRESSING = ["Space", "Enter"];
const PRESSED = "button:not([data-bar])";
const STRIP = "[data-steps]";
const FIELDS = "input, textarea";
const TYPING = `${FIELDS}, .cm-editor, [role=dialog], [role=menu]`;

export function useShortcuts({ isEnabled, transport, handlers, ...rest }: ShortcutsOptions) {
  const { selection, arming, actions, playActions, onEdit } = rest;
  const { armed, add, drop } = arming;
  const { selected, play, select, pickStep } = selection;
  const { isPlaying, isAtRest, rest: settle, turn } = transport;
  const { shortcuts } = useSettings();
  const isTabbing = useRef(false);
  const hasSelection = selected.length > 0;

  const shortcutFor = (keys: string, isRepeat: boolean): (() => unknown) | undefined => {
    const command = commandWith(keys, shortcuts);
    if (isPlaying) {
      if (keys === "Escape") return () => settle();
      return command && WHILE_PLAYING.includes(command) && !isRepeat
        ? handlers[command]
        : undefined;
    }
    if (command) return isRepeat && !REPEATING.includes(command) ? undefined : handlers[command];
    return fixedShortcutFor(keys, isRepeat);
  };

  const fixedShortcutFor = (keys: string, isRepeat: boolean): (() => unknown) | undefined => {
    if (armed && keys === "Escape") return drop;
    if (armed && keys === "Enter") return () => add(armed);
    if (keys === "Escape") return () => (isAtRest ? select([]) : settle());
    const arrow = ARROWS[keys.replace("Shift+", "")];
    if (arrow && !play && !hasSelection) {
      return () => {
        turn(arrow.x + arrow.y);
        if (isWithin(document.activeElement, STRIP)) pickStep();
      };
    }
    if (!isEnabled) return undefined;
    if (arrow) {
      const isBig = keys.startsWith("Shift+");
      if (play) return () => playActions.nudge(arrow.x * (isBig ? BIG_WAIT : WAIT), isRepeat);
      const by = isBig ? BIG_NUDGE : NUDGE;
      return () => actions.nudge({ x: arrow.x * by, y: arrow.y * by }, isRepeat);
    }
    const [only, ...others] = selected;
    switch (keys) {
      case "Mod+A":
        return actions.selectAll;
      case "Delete":
        return shortcuts.delete === undefined ? handlers.delete : undefined;
      case "Enter":
        return only && others.length === 0 && takesTyping(only) ? () => onEdit(only) : undefined;
      default:
        return undefined;
    }
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { target, repeat, defaultPrevented } = event;
    const keys = keysOf(event);
    if (keys?.endsWith("Tab")) isTabbing.current = true;
    if (keys === null || defaultPrevented || isWithin(target, TYPING)) return;
    const isPressing = PRESSING.includes(keys) && isWithin(target, PRESSED);
    if (isPressing && isTabbing.current) return;
    const shortcut = shortcutFor(keys, repeat);
    if (!shortcut && !isPressing) return;
    event.preventDefault();
    shortcut?.();
  });

  const onClipboard = useEffectEvent((event: ClipboardEvent) => {
    const { type, clipboardData, target } = event;
    if (!isEnabled || !clipboardData || isWithin(target, TYPING)) return;
    if (type === "cut" && !canCut(selected)) return;
    if (type === "paste") {
      const text = clipboardData.getData("text/plain");
      void actions.paste({ files: [...clipboardData.files], text });
    } else if (hasSelection && !play) {
      clipboardData.setData("text/plain", type === "cut" ? actions.cut() : actions.copy());
    } else return;
    event.preventDefault();
  });

  const onPress = useEffectEvent(({ target }: PointerEvent) => {
    isTabbing.current = false;
    const { activeElement: field } = document;
    if (!(field instanceof HTMLElement) || !field.matches(FIELDS) || field === target) return;
    flushSync(() => field.blur());
  });

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener("keydown", (event) => onKeyDown(event), { signal });
    window.addEventListener("pointerdown", (event) => onPress(event), { signal, capture: true });
    for (const type of ["copy", "cut", "paste"] as const) {
      document.addEventListener(type, (event) => onClipboard(event), { signal });
    }
    return () => listeners.abort();
  }, []);
}

function isWithin(target: EventTarget | null, selector: string): boolean {
  return target instanceof Element && target.closest(selector) !== null;
}
