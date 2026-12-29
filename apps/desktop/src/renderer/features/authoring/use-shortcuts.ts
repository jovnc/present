import { useEffect, useEffectEvent, useRef } from "react";

import { type CommandName, commandWith } from "@/features/settings/commands";
import { keysOf } from "@/features/settings/keys";

import type { Transport } from "./timeline/use-transport";
import type { Handlers } from "./use-commands";

type ShortcutsOptions = {
  transport: Transport;
  handlers: Handlers;
};

const REPEATING: readonly CommandName[] = ["goBack", "goForward"];
const TURNS: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
const PRESSING = ["Space", "Enter"];
const TYPING = "input, .cm-editor";

export function useShortcuts({ transport, handlers }: ShortcutsOptions) {
  const { isPlaying, isAtRest, rest, turn } = transport;
  const isTabbing = useRef(false);

  const shortcutFor = (keys: string, isRepeat: boolean): (() => unknown) | undefined => {
    const command = commandWith(keys);
    if (isPlaying) {
      if (keys === "Escape") return () => rest();
      return command === "playOrPause" && !isRepeat ? handlers.playOrPause : undefined;
    }
    if (command) return isRepeat && !REPEATING.includes(command) ? undefined : handlers[command];
    return fixedShortcutFor(keys);
  };

  const fixedShortcutFor = (keys: string): (() => unknown) | undefined => {
    if (keys === "Escape") return isAtRest ? undefined : () => rest();
    const by = TURNS[keys];
    return by === undefined ? undefined : () => turn(by);
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { target, repeat, defaultPrevented } = event;
    const keys = keysOf(event);
    if (keys?.endsWith("Tab")) isTabbing.current = true;
    if (keys === null || defaultPrevented || isWithin(target, TYPING)) return;
    const isPressing = PRESSING.includes(keys) && isWithin(target, "button");
    if (isPressing && isTabbing.current) return;
    const shortcut = shortcutFor(keys, repeat);
    if (!shortcut && !isPressing) return;
    event.preventDefault();
    shortcut?.();
  });

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const onPress = () => {
      isTabbing.current = false;
    };
    window.addEventListener("keydown", (event) => onKeyDown(event), { signal });
    window.addEventListener("pointerdown", onPress, { signal, capture: true });
    return () => listeners.abort();
  }, []);
}

function isWithin(target: EventTarget | null, selector: string): boolean {
  return target instanceof Element && target.closest(selector) !== null;
}
