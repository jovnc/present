<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/hero-dark.svg">
  <img src="examples/images/hero-light.svg" width="100%" alt="Fourteen lines of code on the left, the slide they make on the right, and a timeline below. Bars grow, swap into order and turn orange as the name Present is written, then the slide fills the screen.">
</picture>

<h1 align="center">Slides you can script</h1>

<p align="center">
  Present is a desktop app for explaining how things work.<br>
  Draw a slide or type it, time it like a video, and step through it one click at a time.
</p>

<p align="center">
  <a href="#get-started">Get started</a> ·
  <a href="#made-with-present">Examples</a> ·
  <a href="#write-a-figure">Write a figure</a> ·
  <a href="#present-a-web-page">Present a web page</a>
</p>

## Draw it or type it

Drag a shape and its line of code changes. Change the code and the slide redraws.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/arrange-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/arrange-dark.webp">
  <img src="examples/images/arrange-light.webp" width="100%" alt="In the editor, a database is dragged level with a box and the arrow between them follows. It is coloured green and told to grow. Each action writes itself into the code on the right.">
</picture>

## Time it like a video

Each step is one click, and each bar is one animation. Stretch a bar to make it last longer.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/time-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/time-dark.webp">
  <img src="examples/images/time-light.webp" width="100%" alt="On the timeline, a bar is stretched and duration=1 appears in the code. Then the slide plays from the start while the playhead moves across.">
</picture>

## Made with Present

Each one is a single short file. Click a name to read it.

<table>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/checkout-dark.svg">
  <img src="examples/images/checkout-light.svg" width="100%" alt="An order travels from an app, through a queue, to a worker that turns green once it is paid.">
</picture>

**[A system](examples/checkout.figure)**<br>Arrows join two shapes and follow them when they move.

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/merge-sort-dark.svg">
  <img src="examples/images/merge-sort-light.svg" width="100%" alt="Eight numbered tiles sort themselves by merging pairs, then fours, then all eight.">
</picture>

**[An algorithm](examples/merge-sort.figure)**<br>The code really sorts the numbers. The tiles go where it puts them.

</td>
</tr>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/sine-dark.svg">
  <img src="examples/images/sine-light.svg" width="100%" alt="A dot goes round a circle and traces a sine wave as it turns.">
</picture>

**[Some maths](examples/sine.figure)**<br>A loop with <code>sin</code> and <code>cos</code> draws all 24 points.

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/walkthrough-dark.svg">
  <img src="examples/images/walkthrough-light.svg" width="100%" alt="Code runs line by line while a box shows the running total.">
</picture>

**[A code walkthrough](examples/walkthrough.figure)**<br>Highlight one line at a time and show what it changes.

</td>
</tr>
</table>

## Write a figure

A figure is one animated slide, saved as a `.figure` file and written in a small version of Python. This is the whole of the one at the top of the page:

```python
bars = Bars([3, 1, 2, 5, 4], at=(50, 34))
name = Text("Present", size=11, bold=True)
name.next_to(bars, DOWN)
bars.grow(lag=0.1)

step()
bars.swap(0, 1)
bars.swap(1, 2)
bars.swap(3, 4)

step()
with together:
    bars.recolor("#ff5a1f", lag=0.1)
    name.draw(duration=1)
```

`step()` waits for your next click. Animations play one after another, or at the same time inside `with together:`.

Everything you can put on a slide:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/elements-dark.svg">
  <img src="examples/images/elements-light.svg" width="100%" alt="The 22 elements: Text, Code, Box, Pill, Circle, Ellipse, Triangle, Diamond, Hexagon, Star, Chevron, Cylinder, Cloud, Bubble, Page, Line, Arrow, Icon, Bars, Pie, Plot and Table.">
</picture>

<details>
<summary><b>Language reference</b></summary>

<br>

|         |                                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| Appear  | `fade_in`, `draw`, `grow`                                                                                          |
| Change  | `glide_to`, `swap`, `recolor`, `pulse`, `change_to`, `highlight`                                                   |
| Leave   | `fade_out`, `hide`                                                                                                 |
| Place   | `at=`, `to_edge`, `next_to`, `move_to`, `shift`, `Group`                                                           |
| Time    | `step`, `wait`, `with together`, `duration=`, `delay=`, `lag=`                                                     |
| Colours | `INK`, `GRAY`, `RED`, `ORANGE`, `YELLOW`, `GREEN`, `TEAL`, `BLUE`, `PURPLE`, `PINK`, or a code such as `"#ff8800"` |

- The slide is 100 units wide and 56.25 high, measured from the top left.
- `Arrow(a, b)` and `Line(a, b)` join two objects. Select two objects before you add an arrow and it joins them.
- Charts take names too: `Bars([5, 3], labels=["Mon", "Tue"])`.
- When two animations change the same thing at once, the one written last wins.
- Dragging one of a row moves the whole row. Hold Option (Alt on Windows and Linux) to move just that one.
- Loops, conditions, functions, lists and dictionaries work as they do in Python. Imports, classes and files don't.

</details>

## Present a web page

Point Present at an HTML file or an `https://` address, then list where the camera goes. Each line is one click.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/camera-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/camera-dark.webp">
  <img src="examples/images/camera-light.webp" width="100%" alt="A YAML file on the left and a web page on the right. As each line lights up, the camera moves to a chart, down to a table, back to the chart, then out to show the whole page.">
</picture>

Open [`examples/queue.yaml`](examples/queue.yaml) to try it. Space or → goes forward, ← goes back, and Esc ends.

<details>
<summary><b>Everything a step can do</b></summary>

<br>

| Write                                                   | To                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| `page: report.html`                                     | Show a page. It slides in.                                 |
| `page: { to: report.html, entrance: load }`             | Load it in behind a white screen and a progress bar        |
| `page: { to: report.html, entrance: push, from: left }` | Push the last page out, from the `left` or `right`         |
| `camera: top`, `bottom` or `out`                        | Go to the top, the bottom, or far enough out to see it all |
| `camera: { box: [10, 55, 40] }`                         | Zoom to an exact 16:9 area: left, top, size                |
| `camera: { fit: [10, 55, 40, 60] }`                     | Show a whole region: left, top, width, height              |
| `camera: { name: chart, box: [10, 55, 40] }`            | Name a place, so a later step can go back `to: chart`      |
| `camera: { to: chart, entrance: fade }`                 | `fade` or `appear` there, when you don't want the glide    |

Left, width and size are percentages of the screen's width. Top and height are percentages of its height.

For suggestions and checks as you type in VS Code, install the [YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml) and start the file with:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/jovnc/present/main/packages/config/schema.json
```

</details>

## Get started

You'll need [Node.js](https://nodejs.org/) at the version in [`.nvmrc`](.nvmrc) and [pnpm](https://pnpm.io/) at the version in [`package.json`](package.json).

```sh
git clone https://github.com/jovnc/present.git
cd present
nvm use
pnpm install
pnpm desktop start
```

Choose **Open** and pick a file from [`examples`](examples), or **New Figure** to start with an empty slide. Press `?` in the editor to see every keyboard shortcut and change the ones you don't like.

## Work on Present

```mermaid
flowchart LR
  figure([".figure file"]) --> engine["packages/figure<br>runs the code, times the animations"]
  yaml([".yaml file"]) --> config["packages/config<br>checks the steps"]
  config --> core["packages/core<br>works out pages and camera moves"]
  engine --> desktop["apps/desktop<br>the editor and the presenting window"]
  core --> desktop
```

| Run                                          | To                                              |
| -------------------------------------------- | ----------------------------------------------- |
| `pnpm desktop start`                         | Start the app and reload it as you change it    |
| `pnpm test`                                  | Run the unit tests                              |
| `pnpm scripts regression --base origin/main` | Compare figure edits on two commits             |
| `pnpm desktop test:e2e`                      | Build the app and test it end to end            |
| `pnpm desktop test:e2e:rerun`                | Test the last build again                       |
| `pnpm typecheck && pnpm lint && pnpm format` | Check types and code style, and tidy the format |
| `pnpm --filter @present/config test -u`      | Update the YAML schema after changing it        |

### Compare figure edits

In **Actions → Figure regression → Run workflow**, choose a branch and optionally set the base revision, seed and case count. The workflow also runs at midnight Singapore time. It compares 50,000 generated figures and the fixtures against the last figure revision before the past 24 hours. On quiet days it checks the latest figure change against its parent.

Locally, `pnpm scripts regression` compares `HEAD^` with `HEAD` using the fixtures and 1,000 generated figures. Both revisions use the installed dependencies. Use trusted commits. Uncommitted edits are excluded.

A difference can be intentional. Check the reduced example and replay the logged command. For one generated case, use `--case` with its zero-based index instead of `--cases`.

```bash
pnpm scripts regression --base origin/main --head HEAD --seed 1234 --case 17
```

Built with [Electron](https://www.electronjs.org/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Base UI](https://base-ui.com/), [CodeMirror](https://codemirror.net/) and [TypeScript](https://www.typescriptlang.org/).
