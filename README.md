<p>
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="examples/images/headline-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/headline-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/headline-dark.svg">
  <img src="examples/images/headline-light.svg" width="100%" alt="The numbers 3, 1, 2, 5, 4 lift out of a short script and become a bar chart. The view pulls back to show the script and the slide side by side in the Present editor. The bars sort themselves and turn orange, the title Present is written below them, and a click on Present fills the screen.">
</picture>
</p>

<h1 align="center">Slides you can script</h1>

<p align="center">
  A desktop app for engineers, teachers and anyone whose talk explains how something works.<br>
  Write a few lines of Python-like code, or draw on the slide and let Present write them.
</p>

<p align="center">
  <a href="#try-it"><strong>Try it</strong></a> ·
  <a href="#see-it-explain-something">Examples</a> ·
  <a href="#learn-the-language">Language</a> ·
  <a href="#work-on-present">Contribute</a>
</p>

## Change a number, not ten slides

In PowerPoint you'd fix the chart, then the highlight, then the title. Here all three come from one list, so one edit fixes them all.

<p>
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="examples/images/busiest-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/busiest-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/busiest-dark.svg">
  <img src="examples/images/busiest-light.svg" width="100%" alt="Changing Thursday from 31 to 9 in the script redraws the chart, turns Tuesday's bar orange and rewrites the title to Tue was busiest.">
</picture>
</p>

Your slides live in a plain text file, so that whole change is one line to review:

```diff
  days = ["Mon", "Tue", "Wed", "Thu"]
- visits = [12, 19, 15, 31]
+ visits = [12, 19, 15, 9]
```

Edit [`examples/busiest.figure`](examples/busiest.figure) in any editor, and Present shows the new version when you save.

## Draw it or write it

Drag the database into line and the arrow follows. Pick a colour, then how it appears. Every change you make on the slide is written into the script.

<p>
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="examples/images/arrange-dark-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/arrange-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/arrange-dark.webp">
  <img src="examples/images/arrange-light.webp" width="100%" alt="The Orders database snaps into line with App. A click in the Format tab turns it green and a click in the Animate tab makes it grow. The Code tab then shows the new position, color=GREEN and db.grow().">
</picture>
</p>

## Set the pace on a timeline

Stretch a bar to slow an animation down. The steps are listed on the left, and each one waits for your click when you present.

<p>
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="examples/images/time-dark-still.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/time-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/time-dark.webp">
  <img src="examples/images/time-light.webp" width="100%" alt="Stretching the Fade in bar adds duration=0.9 to the script. The playhead then crosses two steps as App, Orders and Worker appear in turn.">
</picture>
</p>

## Present a real web page

Walk a room through a live report instead of screenshots of it. Click **Web page** at the top, or paste a link on the slide. Then scroll or pinch to choose what each step shows, and the camera moves between them.

<p>
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/camera-light-still.webp">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/camera-dark.webp">
  <img src="examples/images/camera-light.webp" width="100%" alt="A script on the left and a web page on the right. As each line lights up, the camera moves to a chart, down to a table, back to the chart, then out to show the whole page.">
</picture>
</p>

It works with any `https://` address, or an HTML file beside your script as in [`examples/queue.figure`](examples/queue.figure).

## See it explain something

Each of these is one short script. Follow a link to read it, or open the file in Present.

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

## Try it

Present runs from source. Install [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/) at the versions in [`.nvmrc`](.nvmrc) and [`package.json`](package.json), then:

```sh
git clone https://github.com/jovnc/present.git
cd present
pnpm install
pnpm desktop start
```

1. Choose **Open…** and select [`examples/present.figure`](examples/present.figure), the script behind the picture at the top of this page.
2. Press **Play** to watch the bars sort themselves.
3. Open **Code** in the side panel, change `[3, 1, 2, 5, 4]` and see the chart follow.
4. Press **Present**. Click or press **→** for each step, **←** to go back and **Esc** twice to finish.

Press `?` in the editor to see or change the keyboard shortcuts.

## Learn the language

Name a thing, then tell it what to do. `step()` waits for your click, and everything inside `with together:` happens at once.

```python
app = Box("App", at=(25, 28))
db = Cylinder("Orders", at=(75, 28))
send = Arrow(app, db)

app.grow()
step()
with together:
    send.draw()
    db.fade_in()
```

**23 things to put on a slide**

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/elements-dark.svg">
  <img src="examples/images/elements-light.svg" width="100%" alt="The 22 elements: Text, Code, Box, Pill, Circle, Ellipse, Triangle, Diamond, Hexagon, Star, Chevron, Cylinder, Cloud, Bubble, Page, Line, Arrow, Icon, Bars, Pie, Plot and Table.">
</picture>
</p>

The 23rd is your own picture. Drop it on the slide, paste it, or write `Image("photo.png", at=(50, 28))`. Pictures you add are kept in an `images` folder beside the figure, so share the folder, not just the file.

**10 ways to move them**

<p>
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="examples/images/moves-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="examples/images/moves-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="examples/images/moves-dark.svg">
  <img src="examples/images/moves-light.svg" width="100%" alt="The ten animations, each playing on a small drawing: fade_in, draw, grow, glide_to, swap, recolor, pulse, change_to, highlight and fade_out.">
</picture>
</p>

<details>
<summary><b>Language reference</b></summary>

<br>

|         |                                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| Style   | `size=`, `color=`, `align=`, `bold=`, `italic=`, `underline=`, `solid=`, `dashed=`                                 |
| Place   | `at=`, `rotation=`, `to_edge`, `next_to`, `move_to`, `shift`, `Group`                                              |
| Time    | `step`, `wait`, `with together`, `duration=`, `delay=`, `lag=`                                                     |
| Colours | `INK`, `GRAY`, `RED`, `ORANGE`, `YELLOW`, `GREEN`, `TEAL`, `BLUE`, `PURPLE`, `PINK`, or a code such as `"#ff8800"` |

- `hide` takes something off the slide at once, with no animation.
- `set` changes one thing's size, style or rotation after it is made: `cards[1].set(width=20, bold=True)`.
- `rotation=45` turns a thing 45 degrees clockwise about its centre. Lines, arrows, charts and tables don't turn.
- The slide is 100 units wide and 56.25 high, measured from the top left.
- `Arrow(a, b)` and `Line(a, b)` join two objects. Select two objects before you add an arrow and it joins them.
- `Image("photo.png", width=40, height=30)` shows a PNG, JPEG, GIF, WebP or SVG from beside the figure. It keeps its proportions inside that size.
- Charts take names too: `Bars([5, 3], labels=["Mon", "Tue"])`.
- When two animations change the same thing at once, the one written last wins.
- Dragging one of a row moves the whole row. Hold Option (Alt on Windows and Linux) to move just that one.
- Loops, conditions, functions, lists and dictionaries work as they do in Python. Imports, classes and files don't.

</details>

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

The page sits under anything else you put on the slide. Each step can bring in one page and move the camera once.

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
