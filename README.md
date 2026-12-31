# Present

Present is a modern presentation tool built for teaching.

## Tech stack

- **App:** [Electron](https://www.electronjs.org/), packaged with [Electron Forge](https://www.electronforge.io/) and bundled with [Vite](https://vite.dev/)
- **UI:** [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), and [shadcn/ui](https://ui.shadcn.com/) on [Base UI](https://base-ui.com/)
- **Language:** [TypeScript](https://www.typescriptlang.org/), with [Zod](https://zod.dev/) to validate messages between the main and renderer processes
- **Testing:** [Vitest](https://vitest.dev/) for unit tests and [Playwright](https://playwright.dev/) for end-to-end tests
- **Tooling:** [pnpm](https://pnpm.io/) workspaces, [oxlint](https://oxc.rs/docs/guide/usage/linter), [oxfmt](https://oxc.rs/docs/guide/usage/formatter), and [Lefthook](https://lefthook.dev/) with [commitlint](https://commitlint.js.org/) for Git hooks

## Quick start

You'll need:

- Node.js, at the version in [`.nvmrc`](.nvmrc)
- pnpm, at the version in the `packageManager` field of [`package.json`](package.json)

Clone the repo, install dependencies, and start the app:

```sh
git clone https://github.com/jovnc/present.git
cd present
nvm use
pnpm install
pnpm desktop start
```

## Writing a presentation

A presentation is a YAML file of steps. For autocomplete and checks as you type in VS Code, install the [YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml) and start the file with:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/jovnc/present/main/packages/config/schema.json
steps:
  - page: report.html
  - camera: { name: chart, box: [10, 55, 40] }
  - camera: { to: bottom, entrance: fade }
  - page: { to: results.html, entrance: load }
  - page:
      to: code.html
      entrance: push
      from: left
```

The schema is generated from the config's own schema; `pnpm --filter @present/config test -u` updates it.

## Making a figure

A figure is one animated slide, saved as a `.figure` file. Start one with **File → New Figure**.

- **Slide:** click or drag elements from the library onto it, then move, resize, group, align and delete them there.
- **Timeline:** each step sits side by side, with a row for each thing and a bar for each animation. Drag a bar to move it, its edges to change how long it lasts, or a step's picture to change the order.
- **Code:** everything you do is written as a small version of Python. Open it at the side to change it by hand, and the slide redraws as you type.
- **Settings:** change the look, how long new animations last, and any keyboard shortcut. Press `?` to see them all.

```python
title = Text("Bubble sort").to_edge(TOP)
bars = Bars([5, 3, 8, 1, 6], at=(50, 44))
labels = [Text(str(i), at=(26 + i * 12, 49)) for i in range(5)]

title.fade_in()

step()
with together:
    bars.grow()
    labels.fade_in()
```

- The slide is 100 units wide and 56.25 high, measured from the top left.
- `step()` waits for you to move on. Animations play one after another, or at the same time inside `with together:`. When two change the same thing at once, the one written last wins.
- `Arrow(a, b)` and `Line(a, b)` join two objects and follow them when they move. Select the objects before you add one and it joins them.
- Colours are names such as `RED` or codes such as `"#ff8800"`. Charts take names too: `Bars([5, 3], labels=["Mon", "Tue"])`.
- Dragging one of a row moves the whole row. Hold Option (Alt on Windows and Linux) to move just that one.

|            |                                                                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Words      | `Text`, `Code`, `Icon`                                                                                                                          |
| Shapes     | `Box`, `Pill`, `Circle`, `Ellipse`, `Triangle`, `Diamond`, `Hexagon`, `Star`, `Chevron`, `Bubble`, `Cylinder`, `Cloud`, `Page`, `Line`, `Arrow` |
| Charts     | `Bars`, `Plot`, `Pie`, `Table`                                                                                                                  |
| Places     | `at=`, `to_edge`, `next_to`, `move_to`, `shift`, `Group`                                                                                        |
| Animations | `fade_in`, `fade_out`, `draw`, `grow`, `glide_to`, `recolor`, `pulse`, `change_to`, `highlight`, `swap`, `hide`                                 |
| Timing     | `step`, `wait`, `with together`, `duration=`, `delay=`, `lag=`                                                                                  |

Loops, conditions, functions, lists and dictionaries work as they do in Python. Imports, classes and files don't.

[`@present/figure`](packages/figure) runs figures without the editor. `runFigure` turns the text into steps and how long each one plays, and `frameAt` says how everything looks at any moment.

## Scripts

Run a script in [`scripts/`](scripts) from the repo root with `pnpm scripts <script-name> <args>`. Paths are relative to the repo root.

- `pnpm scripts migrate-yaml <presentation.yaml>...` rewrites presentations in the old format in place: `zoom` becomes `camera`, a zoom area's name moves inside it, a `rect` becomes a `box` (16:9) or a `fit`, and a step's `entrance` and `from` move into its `page`. It warns about anything present can't show yet, by line, and leaves it as it is.
