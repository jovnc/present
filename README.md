<h1 align="center">Present</h1>

<p align="center">
  Script your slides or draw them on the canvas.
</p>

<p align="center">
  <a href="#get-started"><strong>Get started</strong></a> ·
  <a href="examples/present.figure">Demo script</a> ·
  <a href="#examples">Examples</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/hero-still.svg">
    <img src="examples/images/hero.svg" width="100%" alt="The highlighted line in present.figure follows each swap. Five bars sort themselves, turn orange and fill the screen with the Present title.">
  </picture>
</p>

Present is a desktop app for developers and teachers who give technical talks. Explain a sort with [one script](examples/present.figure) instead of a slide for every swap. Already have a dashboard? [Present the page itself](#present-a-web-page).

## Get started

To run Present from source, install [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/) at the versions in [`.nvmrc`](.nvmrc) and [`package.json`](package.json).

```sh
git clone https://github.com/jovnc/present.git
cd present
pnpm install
pnpm desktop start
```

1. Choose **Open…** and select [`examples/present.figure`](examples/present.figure).
2. Press **Play** to watch the bars sort themselves.
3. Open **Code** in the side panel. Replace `"#ff5a1f"` with `GREEN` and play it again.
4. Press **Present** to show it in its own window. Click or press **→** for each step, **←** to go back and **Esc** twice to finish.

## Edit the slide or the script

Drag the database into line with the app. The arrow follows. Choose green and **Grow** in **Format**, then open **Code** to see the changes.

<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="examples/images/arrange-dark-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/arrange-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/arrange-dark.webp">
  <img src="examples/images/arrange-light.webp" width="100%" alt="The Orders database snaps into line with App. The Format tab shows colour and animation controls. The Code tab shows the new coordinates, color=GREEN and db.grow().">
</picture>

### Set the pace

Drag the right edge of **Recolour** to make the worker take a full second to turn green. Press **Play** to watch both steps. Press `?` to see or change the keyboard shortcuts.

<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="examples/images/time-dark-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/time-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/time-dark.webp">
  <img src="examples/images/time-light.webp" width="100%" alt="Stretching the Recolour bar adds duration=1 to the script. The playhead crosses two steps as App, Orders and Worker appear in sequence.">
</picture>

## Examples

Open any of these files in Present, or follow the links to read the scripts.

<table>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/checkout-dark.svg">
  <img src="examples/images/checkout-light.svg" width="100%" alt="An order travels from an app, through a queue, to a worker that turns green once it is paid.">
</picture>

**[Follow a payment](examples/checkout.figure)**<br>Watch an order wait in a queue until a worker picks it up.

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/merge-sort-dark.svg">
  <img src="examples/images/merge-sort-light.svg" width="100%" alt="Eight numbered tiles sort themselves by merging pairs, then fours, then all eight.">
</picture>

**[Run merge sort](examples/merge-sort.figure)**<br>Change the input list. The same function sorts the numbers and moves the tiles.

</td>
</tr>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/sine-dark.svg">
  <img src="examples/images/sine-light.svg" width="100%" alt="A dot goes round a circle and traces a sine wave as it turns.">
</picture>

**[Trace a sine wave](examples/sine.figure)**<br>Each dot on the wave marks the height of the red dot on the circle.

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/walkthrough-dark.svg">
  <img src="examples/images/walkthrough-light.svg" width="100%" alt="Code runs line by line while a box shows the running total.">
</picture>

**[Step through a loop](examples/walkthrough.figure)**<br>Highlight the line that adds each price and update the running total.

</td>
</tr>
</table>

## Write a figure

A `.figure` file describes one animated slide in a small subset of Python. Choose **New Figure** and paste the [opening demo](examples/present.figure) into the **Code** tab.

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

`step()` starts a new step on the timeline. **Play** runs the steps in order. Inside `with together:`, the bars change colour as the title appears.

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

Walk an audience through a live report without taking screenshots. Open [`examples/queue.figure`](examples/queue.figure) to try it with the [sample report](examples/queue.html).

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/camera-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/camera-dark.webp">
  <img src="examples/images/camera-light.webp" width="100%" alt="A script on the left and a web page on the right. As each line lights up, the camera moves to a chart, down to a table, back to the chart, then out to show the whole page.">
</picture>

Press **Present**, then **Space** or **→** to zoom in on the chart. Advance again to see the table. Use **←** to go back or press **Esc** twice to exit.

```python
report = WebPage("queue.html")
knee = (72, 32, 46)

step()
report.zoom_to(knee)
step()
report.zoom_to(BOTTOM)
```

Use an HTML file in the same folder as your saved script, or an `https://` address. The page sits under anything else you put on the slide. Each step can bring in one page and move the camera once.

<details>
<summary><b>Everything a page can do</b></summary>

<br>

| Write                               | To                                                    |
| ----------------------------------- | ----------------------------------------------------- |
| `report = WebPage("report.html")`   | Show a page, starting at its top. It slides in.       |
| `report.slide_in()`                 | Choose the step it slides in, or bring it back later  |
| `report.load_in()`                  | Bring it in behind a white screen and a progress bar  |
| `report.push_in(LEFT)`              | Push the last page out, from the `LEFT` or `RIGHT`    |
| `report.zoom_to(BOTTOM)`            | Glide to a place on the page                          |
| `report.fade_to(BOTTOM)`            | Fade to it                                            |
| `report.jump_to(BOTTOM)`            | Show it at once                                       |
| `report.zoom_to(TOP)` or `BOTTOM`   | Go to the first or last screen of the page            |
| `report.zoom_to(WHOLE)`             | Go far enough out to see it all                       |
| `report.zoom_to((72, 32, 46))`      | Fill the screen with an exact area: x, y, width       |
| `report.zoom_to((50, 84, 100, 30))` | Fit a whole region on the screen: x, y, width, height |
| `knee = (72, 32, 46)`               | Name a place, so any step can go to `knee`            |

The numbers are on the slide's grid, and `x, y` is the centre of the area. The page is 100 across and 56.25 down for each screen height, so the second screen starts at 56.25.

</details>

## Work on Present

<details>
<summary><b>Project structure and development commands</b></summary>

```mermaid
flowchart LR
  figure([".figure file"]) --> engine["packages/figure<br>runs the code, times the animations"]
  engine --> desktop["apps/desktop<br>the editor and the presenting window"]
  core["packages/core<br>works out pages and camera moves"] --> desktop
```

| Run                                          | To                                              |
| -------------------------------------------- | ----------------------------------------------- |
| `pnpm desktop start`                         | Start the app and reload it as you change it    |
| `pnpm test`                                  | Run the unit tests                              |
| `pnpm desktop test:e2e`                      | Build the app and test it end to end            |
| `pnpm desktop test:e2e:rerun`                | Test the last build again                       |
| `pnpm typecheck && pnpm lint && pnpm format` | Check types and code style, and tidy the format |

Built with [Electron](https://www.electronjs.org/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Base UI](https://base-ui.com/), [CodeMirror](https://codemirror.net/) and [TypeScript](https://www.typescriptlang.org/).

</details>
