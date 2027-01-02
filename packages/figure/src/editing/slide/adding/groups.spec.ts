import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import { groupObjects, ungroupObjects } from "./groups";

type Grouping = [what: string, words: string[], diff: string];

const GROUPINGS: Grouping[] = [
  [
    "things with names",
    ["a", "b"],
    `
  a = Text("a")
  b = Text("b")
+ group = Group(a, b)
  a.fade_in()
`,
  ],
  [
    "a whole row by its one name, and names what has none",
    ["title", "0", "1"],
    `
- Text("title")
+ text = Text("title")
  row = [Text(str(i)) for i in range(2)]
+ group = Group(text, row)
`,
  ],
  [
    "things a loop makes",
    ["b", "title"],
    `
+ texts = []
  for word in "abc":
-     Text(word)
+     text = Text(word)
+     texts.append(text)
  title = Text("title")
+ group = Group(texts[1], title)
`,
  ],
];

describe("grouping", () => {
  it.each(GROUPINGS)("groups %s", (_, words, diff) => {
    const { before, after } = sidesOf(diff);
    expect(groupedIn(before, words)?.program.source).toBe(after);
  });

  it("ungroups back to the same code, or to a list when the group is used", () => {
    const source = 'a = Text("a")\nb = Text("b")\n';
    const grouped = groupedIn(source, ["a", "b"]);
    expect(grouped && ungroupObjects(grouped, grouped.objects)?.program.source).toBe(source);
    const used = run(`${source}pair = Group(a, b)\npair.fade_in()\n`);
    const loose = ungroupObjects(used, used.objects);
    expect(loose?.program.source).toBe(`${source}pair = [a, b]\npair.fade_in()\n`);
    const cleared = run(`${source}pair = Group(a, b)\nGroup(a, b).fade_out()\n`);
    const kept = ungroupObjects(cleared, cleared.objects);
    expect(kept?.program.source).toBe(`${source}Group(a, b).fade_out()\n`);
  });
});

function groupedIn(source: string, words: string[]) {
  const figure = run(source);
  return groupObjects(
    figure,
    figure.objects.filter(({ initial }) => words.includes(initial.text)),
  );
}
