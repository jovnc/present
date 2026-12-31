import { type AnimationName, ANIMATIONS } from "../../language/catalogue";
import type { Signature } from "../../language/signature";
import { Color, isHex, type Paint } from "../../objects/slide";
import type { Figure } from "../../run";
import { callAt, TIMES, withArgument } from "../program/calls";
import { type Edit, edited } from "../program/edits";
import { writeValue } from "../program/write";
import { settingsFor } from "../slide/insert";
import { type ChangedPlay, type Play, playLike } from "./plays";
import { numberIn, settingsOf } from "./times";

const COUNTS = ["line", "last", "first", "second"] as const;

export type PlaySetting =
  | { name: "color"; value: Paint | null }
  | { name: (typeof COUNTS)[number]; value: number };

export function playSettings({ program }: Figure, play: Play): PlaySetting[] {
  const rules: Signature = ANIMATIONS[play.name];
  const given = settingsOf(program, play);
  if (rules["color"]?.type === "color") {
    const color = given.get("color")?.value;
    const text = color ? program.source.slice(color.from, color.to) : rules["color"].default;
    const hex = text?.slice(1, -1) ?? "";
    const named = Object.values(Color).find((each) => each === text) ?? null;
    return [{ name: "color", value: isHex(hex) ? hex : named }];
  }
  let value: number | null = null;
  return COUNTS.filter((setting) => Object.hasOwn(rules, setting)).flatMap((setting) => {
    const count = given.get(setting);
    if (count) value = numberIn(program, count);
    return value === null ? [] : [{ name: setting, value }];
  });
}

export function changePlay(
  figure: Figure,
  play: Play,
  setting: PlaySetting["name"],
  value: Paint | number,
): ChangedPlay | null {
  const { program } = figure;
  const given = settingsOf(program, play).get(setting);
  const written = writeValue(setting === "color" ? "color" : "number", value);
  const edit = given
    ? { from: given.value.from, to: given.value.to, insert: written }
    : withArgument(program, play.source, setting, written);
  return playAfter(figure, play, edit);
}

export function replacePlay(
  figure: Figure,
  play: Play,
  name: AnimationName,
  words: string,
): ChangedPlay | null {
  const { program } = figure;
  const call = callAt(program, play.source);
  const member = call?.firstChild?.getChild("PropertyName");
  if (!call || !member) return null;
  const times = [...settingsOf(program, play)]
    .filter(([setting]) => TIMES.has(setting))
    .map(([setting, { value }]) => `${setting}=${program.source.slice(value.from, value.to)}`);
  const settings = settingsFor(figure, name, play.step, play.objects, words);
  const written = [settings, ...times].filter(Boolean).join(", ");
  const edit = { from: member.from, to: call.to, insert: `${name}(${written})` };
  return playAfter(figure, { ...play, name }, edit);
}

function playAfter(figure: Figure, play: Play, edit: Edit): ChangedPlay | null {
  const next = edited(figure, [edit]);
  const after = next && playLike(next, play);
  return next && after ? { figure: next, play: after } : null;
}
