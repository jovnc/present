import {
  type AnimationName,
  type ChangedPlay,
  changePlay,
  type Figure,
  LONGEST_STEP,
  type Paint,
  type PlaySetting,
  playsOf,
  removePlay,
  replacePlay,
  type Retimed,
  retimer,
} from "@present/figure";
import { useTranslations } from "use-intl";

import { SHORTEST } from "../seconds";
import type { Refusal, Writing } from "./use-outcomes";
import type { SelectionState } from "./use-selection";

type PlayActionsOptions = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  write: (next: Figure, how?: Writing) => void;
  onNotice: (notice: string) => void;
  onRefuse: (reason: Refusal) => void;
  onShow: (step: number) => void;
};

export type PlayActions = ReturnType<typeof usePlayActions>;

export function usePlayActions({ figure, step, selection, ...options }: PlayActionsOptions) {
  const { write, onNotice, onRefuse, onShow } = options;
  const t = useTranslations("Authoring.notices");
  const { play, pickPlay, select } = selection;

  const keep = (
    changed: ChangedPlay | null,
    otherwise: Refusal,
    others: string | null = null,
    how?: Writing,
  ) => {
    if (!changed) {
      onRefuse(otherwise);
      return;
    }
    const { figure: next, play: now } = changed;
    write(next, how);
    if (now.step !== step) onShow(now.step);
    pickPlay(now, next);
    const times = playsOf(next).filter(({ source }) => source.from === now.source.from).length;
    if (times > 1) onNotice(t("repeats"));
    else if (others !== null) onNotice(others);
  };

  const finish = (retimed: Retimed | null, how?: Writing) =>
    keep(retimed, "cannotRetime", retimed && !retimed.isAlone ? t("othersMoved") : null, how);

  const move = (start: number, to = play?.step, how?: Writing) => {
    if (!play || to === undefined) return;
    if (to === play.step && start === play.start) return;
    finish(retimer(figure, play)({ step: to, start, end: start + play.end - play.start }), how);
  };

  const isTime = (seconds: number, least: number, now: number) => {
    const most = Math.floor(now + LONGEST_STEP - (figure.stepLengths[step] ?? 0));
    const isFine = seconds >= least && seconds <= most;
    if (!isFine) onNotice(t("needsSeconds", { least, most }));
    return isFine;
  };

  return {
    finish: (retimed: Retimed | null) => finish(retimed),
    startAt: (seconds: number) => {
      if (play && isTime(seconds, 0, play.start)) move(seconds);
    },
    lastFor: (seconds: number) => {
      if (!play || !isTime(seconds, SHORTEST, play.end - play.start)) return;
      const { start } = play;
      finish(retimer(figure, play)({ step: play.step, start, end: start + seconds }));
    },
    nudge: (by: number, isRepeat: boolean) => {
      if (!play || by === 0) return;
      move(Math.max(0, Math.round((play.start + by) * 10) / 10), play.step, { isRepeat });
    },
    moveTo: (to: number) => move(figure.stepLengths[to] ?? 0, to),
    change: (setting: PlaySetting["name"], value: Paint | number) =>
      play && keep(changePlay(figure, play, setting, value), "cannotChangeAnimation"),
    replace: (name: AnimationName, words: string) =>
      play && keep(replacePlay(figure, play, name, words), "cannotChangeAnimation"),
    remove: () => {
      const next = play && removePlay(figure, play);
      if (next) {
        write(next);
        select([]);
      } else onRefuse("cannotRemoveAnimation");
    },
  };
}
