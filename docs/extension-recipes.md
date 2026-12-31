# Extension recipes

The files each kind of extension touches, and the mistakes the checks don't catch.

- `figure/` is `packages/figure/src/`, `authoring/` is `apps/desktop/src/renderer/features/authoring/`, and `en/` is `apps/desktop/src/shared/i18n/en/`.
- Start in the package. `pnpm typecheck` then lists most of the app entries you still owe. Fix package errors first, because they can hide the app's.
- `README.md` lists the shapes, animations and step keys, so add yours there.

## A shape

For an outline with words inside. Copy `Hexagon` (corners) or `Cloud` (curves).

1. `figure/objects/shape.ts`: add it to `ObjectKind`.
2. `figure/objects/shapes.ts`: add it to `SHAPES`. List `corners` in order around the edge, from -1 to 1 with y pointing down. Or give a `curve`, with `arrowsMeet` and `fills`.
3. `authoring/model/appearance.ts`: add its section and icon to `ELEMENTS`.
4. `en/figure.json`: `kinds` and `descriptions`. `en/authoring.json`: `elements.names` and `elements.searchWords`.

Its settings, drawing, arrows, animations and Elements tile come from `SHAPES`.

**Check:** add a case to the arrow tests in `figure/animation/frame.spec.ts`, so an arrow stops at the new edge. Look at the shape in the app too: no test sees a wrong outline.

**Trap:** anything else, such as a chart, also needs entries in `OBJECTS`, `ABILITIES`, `boxOf` and `Drawing`.

```sh
pnpm --filter @present/figure exec vitest run src/animation/frame.spec.ts
```

## An animation

Copy `fade_out` (no settings) or `recolor` (one setting).

1. `figure/language/animations.ts`: add it to `ANIMATIONS` with `inPlace`, or `entrance` if it brings things in. Limit it to some kinds with `needs`.
2. `authoring/model/appearance.ts`: add its colour to `ANIMATION_COLORS`.
3. `en/figure.json`: `descriptions`. `en/authoring.json`: `animations`.
4. `figure/editing/code/suggest.spec.ts`: add it to the expected suggestions, in `ANIMATIONS` order.

If it changes a number that `Look` doesn't have, add the resting value to `RESTING` in `figure/objects/effects.ts`, then draw it in `authoring/drawing/`. If the number is for an `entrance`, rest it at 1 and add it to `ENTRANCES` in the same file, which hides the object until the entrance starts.

`duration`, `delay`, `lag`, groups, the timeline and the animation tiles need no extra work.

**Check:** in `figure/animation/frame.spec.ts`, test the look at the start, halfway and at the end.

**Traps:**

- A required setting needs an `example`, or a case in `settingsFor` (`figure/editing/slide/insert.ts`). Without one the editor offers the animation but can't add it.
- A new number that nothing draws passes every check.
- The Format panel edits only the settings that `playSettings` knows, such as `color`. Others can be changed only in code.

```sh
pnpm --filter @present/figure exec vitest run src/animation/frame.spec.ts src/editing/code/suggest.spec.ts
```

## An editing command

Copy `spreadAcross`, from `spreadObjects` to its button.

1. `figure/editing/slide/`: write a function that takes the figure, selection and moment, and returns the changed figure, or `null` if it can't. Export it from `figure/index.ts`.
2. `authoring/model/use-actions.ts`: call it, as `arrange` does: `finish({ figure: next })` for a figure, or `refuse("cannotArrange")` for `null`.
3. `apps/desktop/src/renderer/features/commands/commands.ts`: add it to `COMMANDS`, with `keys: null` for no shortcut.
4. `en/settings.json`: name it in `commands`.
5. `authoring/use-handlers.ts`: add its handler, only for selections it works on.
6. Add a button with `command("name")` in `authoring/format/arrange-section.tsx` or `authoring/canvas/selection-menu.tsx`.

**Check:** add a before-and-after diff to the function's spec, as in `figure/editing/slide/arrange.spec.ts`.

**Traps:**

- A command with no handler passes typecheck and the command tests, but does nothing.
- On a later step, `finish` tries to leave earlier steps alone by turning a move, colour or text change into an animation. If it can't, as with a new width or something that others sit `next_to`, it writes the edit as it is and tells the user if earlier steps changed. `keep` always writes the edit as it is, and says nothing.
- A new reason to refuse goes in `Refusal` (`authoring/model/use-outcomes.ts`) and in `notices` in `en/authoring.json`.

```sh
pnpm --filter @present/figure exec vitest run src/editing/slide/arrange.spec.ts
pnpm desktop exec vitest run --dir src src/renderer/features/commands
```

## A config key

Copy `camera` for a key on a step, or its `entrance` for a key inside `page` or `camera`.

1. `packages/config/src/schema.ts`, or `fields/camera.ts` or `fields/page.ts` beside it: add the key with `.optional()` and `.describe()`.
2. `packages/config/src/errors.ts`: add a `ConfigErrorCode`, list it in `STEP_ERROR_CODES`, and map the key to it in `STEP_FIELD_CODES`.
3. `en/config.json`: write the error's message.
4. `packages/core/src/presentation/`: add it to the type, such as `Step`.
5. Carry it across in `toPresentation` (`packages/config/src/parse.ts`), `toCameraMove` or `toPageMove`, then use it in `packages/core/src/playback/` or the app.
6. Update `packages/config/schema.json`, which editors use for suggestions:

```sh
pnpm --silent --filter scripts exec node --import jiti/register -e 'import("../packages/config/src/schema.ts").then(({ default: { configJsonSchema } }) => console.log(JSON.stringify(configJsonSchema(), null, 2)))' > packages/config/schema.json
```

**Check:** in `packages/config/src/parse.spec.ts`, test a good value, a missing one, and a bad one with its line. The unknown-key test lists every allowed key, so add yours.

**Traps:**

- Until step 5, the key is accepted and then dropped without an error.
- Nothing checks that `schema.json` is current.
- A new required field on `Step` also has to go in the steps that the `packages/core` specs build.

```sh
pnpm --filter @present/config test
pnpm --filter @present/core test
```
