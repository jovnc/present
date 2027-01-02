import { describe, expect, it } from "vitest";

import { run, SAMPLE } from "../../fixtures";
import { suggestionsAt } from "./suggest";

const ON_TEXT =
  "fade_in fade_out draw glide_to recolor pulse change_to to_edge next_to move_to shift hide set text";

describe("autocomplete while typing", () => {
  it.each([
    ["title.|", ON_TEXT],
    ["labels[0].|", ON_TEXT],
    ["bars[i].|", "fade_in fade_out grow recolor pulse hide value"],
    ["Line(title, note).|", "fade_in fade_out draw recolor pulse hide set"],
    ["RED.|", ""],
    ["title.recolor(|", "INK GRAY RED ORANGE YELLOW GREEN TEAL BLUE PURPLE PINK"],
    ["title.to_edge(|", "TOP BOTTOM LEFT RIGHT"],
    ["note.next_to(title, |", "DOWN UP LEFT RIGHT"],
    ["note.next_to(|", "title note bars marker"],
    ["title.set(|", "size= bold= italic= underline= rotation= layer="],
    ["marker.set(|", "dashed= bend= layer="],
    ["bars.set(|", "layer="],
    ['WebPage("a.html").|', "zoom_to fade_to jump_to slide_in push_in load_in"],
    ['WebPage("a.html").zoom_to(|', "TOP BOTTOM WHOLE"],
    ['WebPage("a.html").push_in(|', "LEFT RIGHT"],
    ["Group(|", "title note bars marker labels"],
    ['Text(f"{title.|', ON_TEXT],
    ['Text("tit|', null],
    ['Icon("person-runn|', "person-running"],
    ['Icon("server-cog|', null],
    ["# tit|", null],
    ["def |", null],
    ["def tit|", null],
  ])("offers what fits at %s", (typed, names) => {
    const at = SAMPLE.length + typed.indexOf("|");
    const offered = suggestionsAt(SAMPLE + typed.replace("|", ""), at, run(SAMPLE), false);
    expect(offered && offered.items.map(({ name }) => name).join(" ")).toBe(names);
  });

  it("knows which values fit while one is being typed", () => {
    const typed = `${SAMPLE}title.to_edge(T`;
    const offered = suggestionsAt(typed, typed.length, run(SAMPLE), false)?.items ?? [];
    const fitting = offered.filter(({ fits }) => fits).map(({ name }) => name);
    expect(fitting).toEqual(["TOP", "BOTTOM", "LEFT", "RIGHT"]);
    expect(offered.map(({ name }) => name)).toContain("TEAL");
  });

  it("knows what a list's methods take", () => {
    const typed = `${SAMPLE}labels.`;
    const offered = suggestionsAt(typed, typed.length, run(SAMPLE), false)?.items ?? [];
    const takes = new Map(offered.map((item) => [item.name, Object.keys(item.takes ?? {})]));
    expect(takes.get("append")).toEqual(["item"]);
  });

  it("leaves out a list that contains itself", () => {
    const source = `${SAMPLE}labels.append(labels)\n`;
    const typed = `${source}Group(`;
    const offered = suggestionsAt(typed, typed.length, run(source), false)?.items;
    expect(offered?.map(({ name }) => name)).toEqual(["title", "note", "bars", "marker"]);
  });
});
