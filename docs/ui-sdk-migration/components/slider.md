# Slider on UI SDK

> Task 3 (2026-11-14): the look is `src/stylex/slider.ts` (`@celados/glaze/stylex/slider`,
> `sliderStyle(options)` → one function per part by role (root, area, control, rail, track, fill, thumb, steps, the value and editor parts, the hover and thumb bubbles, the rows' occluders and labels), `look` picking each part's styles, and `sliderStyleList`, `sliderStepAt(fraction)`; the hover preview and track press stay `createSliderPointer` (`motion/slider`), whose JSDoc states the structure it needs and what it writes); the component imports public layers only, and
> `stories/fluid/slider-composed.tsx` builds it from the public layers.

<!--
Component card (plan §7.1) and, once the work is done, the component's record (conventions §12).
`bun scripts/migration-card.mjs slider` fills the derived parts; the dispatcher fills the rest
before dispatch; the implementer keeps it as the record and fills the sections marked
"Implementer". This is the only document a component PR writes.
-->

## Card (dispatcher)

| Field            | Value                                                  |
| ---------------- | ------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/slider`                                 |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/slider.md` |
| Twin             | Switch (a simple control)                              |
| Budget           | M (3 points, plan §7.3)                                |
| Styled file      | `src/components/slider.tsx`                            |
| Style files      | `src/styles/slider.stylex.ts`                          |
| Motion files     | `src/motion/fluid/slider.ts`                           |
| Seam to add      | `src/primitives/slider.ts`                             |

**Oracle** (read for what they achieve, not their structure):

- Stories: `stories/fluid/slider-docs.tsx`, `stories/fluid/slider.stories.tsx`
- Tests: `tests/storybook/read-only.spec.ts`, `tests/storybook/slider.spec.ts`, `tests/range-slider.spec.ts`

**Old gate entries** (dropped automatically once `map/slider.json` lists the export; read them
for the keys Glaze owned and why):

- `scripts/generate-machine-props-check.mjs:148: 'slider#Slider': {`

**Legacy ledger rows** this component's rebuild removes (each file is rebuilt, moved into your
own files, or no longer coupled; `bun run migration:regen` drops its line):

- `src/components/slider.tsx`
- `src/motion/fluid/slider.ts`
- `tests/storybook/slider.spec.ts`

**Legacy-layer files that stay** until Phase 5 (the headless layer, `src/headless/**`,
`tests/headless/**`): do not edit or remove them; their ledger lines stay.

- none

**Call sites** to update (patterns, stories, examples):

- `stories/fluid/value-input-cases.tsx`
- `stories/fluid/slider-docs.tsx`
- `stories/fluid/read-only-cases.tsx`
- `stories/foundations/color.stories.tsx`
- `stories/previews/motion-inputs-probe.tsx`
- `stories/previews/motion-attach-probe.tsx`
- `stories/previews/fluid-fixture.tsx`

**Known traps** (from decisions.md and pitfalls.md; the dispatcher adds what applies): a pending
controlled `value` (render through `oncePending`); `touch-action: none` on what a pointer drags;
`:dir()` lowered by Lightning CSS (RTL through UI SDK's logical `inset-inline`, no `:dir()`);
StyleX evaluates `stylex.attrs()` conditions at build time (a same-scope arrow such as `range()`
fails "Referenced constant is not defined": read it through a `view` getter, as Tabs does);
forced colors drop `box-shadow` (the knob's ring is an outline).

**Layout-changing props** to answer (conventions §6): `orientation` (answered: the `track` look
draws a vertical pill, 18px wide, at least 120px tall, filling from the bottom; `pips` and
`scrubber` draw one horizontal value and say so in the JSDoc), the value's shape (a number or
an array: one thumb per number, the fill between a range's ends), `minStepsBetweenThumbs`
(UI SDK's, no layout), `disabled` (faded) / `readOnly` (unchanged look, as before), `format` /
`locale` (the value's width is reserved for the widest of `min` and `max`, as FF does).

## Requirements (implementer)

Read from `src/components/slider.tsx`, `src/styles/slider.stylex.ts`,
`src/motion/fluid/slider.ts` and `src/utils/slider.ts` on `origin/next`, their stories
(`slider-docs.tsx`, `slider.stories.tsx`, the fluid fixture's `fluid-slider` rows) and tests
(`tests/storybook/slider.spec.ts`, `tests/range-slider.spec.ts`, the slider block of
`tests/storybook/read-only.spec.ts`, `verification/fluid/slider-semantics.ts`). The old component
was two engines chosen at mount (the comfortable row at default density, the compact track at
compact density or whenever a compact-only prop was set), each a motion attachment over an
invisible Ark slider. The engines, the density measuring and the Ark layer are mechanism; what they
drew and how it moved is experience, and is kept.

| #   | Requirement (from the old component)                                                                                                                                                                | Experience or mechanism | How it is met on UI SDK                                                                                                                                                                                                                                                                                                         | Test                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| R1  | Compact (`track`) row: the value at the side in a 36px band, an 18px bordered pill 1px inside it, a 20px knob box with FF's 16px white knob, 1px inside the pill's border at both ends              | experience              | The root is the row (`left` / `right`: flex row, 8px gap, 8px bottom margin). UI SDK's control is the 36px band, Glaze's pill sits in it (top 9, inset 1), UI SDK's track is the knob centers' span (10px in, `position: relative` from UI SDK, so in flow with margins), the thumb is the 20px box and its `::before` the knob | "track look: …"; geometry table                                                          |
| R2  | The compact fill: one value from the pill's inner start to 1px past the knob's center; a range from 1px past the first knob's center to 1px past the last's                                         | experience              | UI SDK's indicator with Glaze's start padding (`fillSingle`) or a 1px start margin (`fillRange`)                                                                                                                                                                                                                                | "track look: …", "a press on the track moves the nearest thumb …"                        |
| R3  | `valuePosition`: `left` (default), `right`, `top`, `bottom`, `tooltip` (a bubble over each thumb while the area is hovered or a thumb pressed, 16px of room above)                                  | experience              | Glaze layout prop on the `track` look; the bubble is a child of UI SDK's thumb, its text the thumb's own `thumbValue`                                                                                                                                                                                                           | "value position: …"; geometry and hover tables                                           |
| R4  | The value at a side, above or below: "<label>: value", reserved to the widest of `format(min)` and `format(max)`, semibold while the area is hovered or pressed                                     | experience              | UI SDK's `SliderValue` (`<output>`) with Glaze's ghosts; the value texts are UI SDK's formatted text                                                                                                                                                                                                                            | geometry table, "value position: …"                                                      |
| R5  | Click-to-edit: a click on a value opens a number field; Enter or blur commits it clamped and snapped, Escape cancels                                                                                | experience              | Glaze's editing state (`editing` + a plain `active` index) over UI SDK's value, a native `<input type="number">` named "Edit <thumb name>", committed through the controller; Enter and Escape return focus to the thumb                                                                                                        | "click-to-edit: …"                                                                       |
| R6  | Hover preview: a band from the nearest knob to where a press would land, and that value in a bubble 100ms after the pointer arrives; not on touch; hidden while pressed                             | experience              | `src/motion/fluid/slider.ts` (`createSliderPointer`): FF's math from the pointer to the value, written on Glaze's preview and bubble (`data-shown`); CSS fades them on the tokens                                                                                                                                               | "hover preview: …", touch, reduced motion; hover table                                   |
| R7  | Default-density rows (`pips`, `scrubber`): a 32px bordered row, label and value inside, pips masked out to the fill's edge, the 2px line, text and line lighting on hover, a ring on keyboard focus | experience              | UI SDK's control around Glaze's row; UI SDK's track spans the row's border box; FF's formulas (fill edge `20 + p(w - 20)`, line `12 + p(w - 24)`, scrubber line `p·w - 8`, 9px in at the minimum, fill empty at the minimum) from `--glaze-slider-*` written from UI SDK's state                                                | "pips: the line …", "scrubber: …", "pips: hover lights …"                                |
| R8  | Which design a call site gets: the row at default props, the track for `size="compact"` or a track-only prop                                                                                        | experience              | `variant` defaults from props only (see the JSDoc); the old measuring of the density theme is mechanism and is gone, a codemod rule covers call sites that relied on it                                                                                                                                                         | "the default look follows the props …"                                                   |
| R9  | Non-uniform `steps`: each entry at its numeric place, presses snap to the nearest, keys walk neighbours, the value is the entry                                                                     | experience              | Glaze's snap layer (below)                                                                                                                                                                                                                                                                                                      | "a value list sits …", contract "a value list: …", SSR                                   |
| R10 | Keys and programmatic changes spring the knob (moderate); the row's fill and line spring on the fast tier, pips also while dragging                                                                 | experience              | CSS transitions of UI SDK's inline positions on the generated spring tokens                                                                                                                                                                                                                                                     | "a key press springs … both bounds measured"                                             |
| R11 | A press on the track springs the knob there, then the drag follows; a drag of the knob follows the pointer                                                                                          | experience              | The travel transition is off under `[data-dragging]` except while `[data-track-press]` (set by Glaze on a press that is not on a thumb, for the thumb's own transition time)                                                                                                                                                    | "a press on the track springs …", "a dragged thumb sits under the pointer …"             |
| R12 | Step dots on the track (`showSteps`), hidden under the fill, growing 4 → 5px on hover (moderate)                                                                                                    | experience              | Glaze's dots at their fractions; opacity from `--glaze-slider-p0/p1`                                                                                                                                                                                                                                                            | "showSteps draws …"                                                                      |
| R13 | Keys: arrows (Up/Down too), Shift/Page by `largeStep`, Home/End, RTL, bounds; range thumbs never cross; `minStepsBetweenThumbs`                                                                     | experience              | UI SDK                                                                                                                                                                                                                                                                                                                          | contract (LTR and RTL)                                                                   |
| R14 | An app's native key and pointer handlers can cancel the behavior (`preventDefault()`)                                                                                                               | experience (Glaze rule) | Glaze runs the app's `onKeyDown`, `onKeyUp` and pointer handlers as capture listeners on the group, before UI SDK's, which skips a canceled event                                                                                                                                                                               | "an app key or pointer handler runs before UI SDK …"                                     |
| R15 | Naming: one thumb by `label` / `aria-label`; range thumbs "<label> minimum" / "maximum"; per-thumb names; from outside                                                                              | experience              | `aria-label` on each thumb; `thumbLabels`; UI SDK's `Field` + `FieldLabel` from outside (the thumbs' input ids are UI SDK's)                                                                                                                                                                                                    | "names: …", "labelling from outside: …", contract                                        |
| R16 | Disabled (faded 0.5, out of reach), read-only (focusable, unchanged), form (`name`, `form`, reset), color rail, `color`, `size`, `styles`, native attributes                                        | experience              | UI SDK's options and Glaze's styles (as in the first version of this record)                                                                                                                                                                                                                                                    | "disabled …", "read-only …", "form …", fieldset, "a color rail …", "native attributes …" |
| R17 | Reduced motion keeps fades, drops travel and the bubbles' lift; forced colors; touch never scrolls; released on unmount                                                                             | experience              | CSS branches; UI SDK's `touch-action`; leak check                                                                                                                                                                                                                                                                               | reduced motion, forced colors, touch, leak checks                                        |
| R18 | Vertical (new: the old engines withheld `orientation`)                                                                                                                                              | new                     | `track` look on `[data-orientation="vertical"]` (Glaze's pill and dots read the root's orientation)                                                                                                                                                                                                                             | "vertical: …", contract                                                                  |
| D1  | The engines picked by measuring the density theme; `ids`; Ark's invisible behavior layer; `getAriaValueText`'s separate spoken text; `onFocusChange`; `invalid`; `fillStyles`                       | mechanism               | Dropped: see the map (`variant`, `ids` → `label` / Field, `getAriaValueText` → `format`, `onFocusChange` → `onFocusIn` / `onFocusOut`, `invalid` → UI SDK Field); `fillStyles` had no call site                                                                                                                                 | —                                                                                        |

### The value list (R9)

`steps` takes any list of finite numbers (sorted and deduplicated by Glaze; two or more; a finite
span). The entries need not share a grid: no step is computed from their gaps. How it sits on UI
SDK, which has no value-list option:

- **What UI SDK is given.** `min` and `max` are the list's ends. `value` is Glaze's: in list mode
  (fixed when the slider mounts, from `steps !== undefined`) Glaze always passes UI SDK a
  controlled `value`, the app's `value` or Glaze's own signal (from `defaultValue`, else the first
  entry), and withholds `defaultValue` (UI SDK takes one of the two; a form reset still proposes
  the value UI SDK started with). UI SDK shows a controlled value where it is (its snapping applies
  only to what it proposes), so `1 / 3` sits at 33.33%. `step` is the decimal grid every entry is
  written on, `10^-p` with `p` the most decimal places an entry has in JavaScript's own writing
  (`1e-16` for `1 / 3`, `1e-17` for `0.1 + 0.2`, `1e-7` for `1e-7`): the thumbs' native range
  inputs round their value to their step from `min` in decimal, and every entry is on that grid,
  so each input holds its entry; and a pointer nearer another entry is always off the current
  value, so UI SDK reports it. When that grid has no finite number of steps across the span
  (entries of very different magnitudes), a binary fraction of the span at most a quarter of the
  closest gap (2^40 steps at most) does the pointer's part. `minStepsBetweenThumbs` reaches UI SDK
  as 0; Glaze keeps it in entries. Without an app `format`, Glaze passes one that writes each entry
  in full (as many fraction digits as the entries have; JavaScript's own writing past 20 places or
  1e21), because UI SDK's default takes its fraction digits from `step`.
- **Where Glaze snaps.** Glaze wraps `onValueChange`. Every change UI SDK proposes is canceled
  (`details.cancel()`) and turned into an entry: a press or a drag, the entry nearest the pointer's
  own place on the track (`details.event`, not UI SDK's step); a screen reader's adjustment, the
  neighbouring entry in the direction UI SDK moved; a form reset or a controller, each number's
  nearest entry. Range neighbours bound a thumb, `minStepsBetweenThumbs` entries apart. When the
  entry differs from the value, the app's `onValueChange` hears it once, with the entry itself (no
  arithmetic on it) and a `details.cancel()` that keeps the value; then Glaze holds it. UI SDK's
  `onValueCommit` at the end of a press or drag carries the controlled value, so the entry.
- **How keys are handled.** Glaze handles a thumb's keys itself, in the capture listener on the
  group, after the app's `onKeyDown` (a canceled key is left alone), and cancels the key so UI SDK
  skips it: ArrowRight and ArrowUp go to the next entry, ArrowLeft and ArrowDown to the previous
  (right to left, horizontal: ArrowRight goes down, ArrowLeft up; UI SDK's map), Page Up / Page
  Down and Shift with an arrow by `largeStep` entries (default 10, as `origin/next`, where Zag's
  `largeStep` counted list indexes), Home and End to the ends or as far as the neighbours allow.
  From a value between two entries, the next entry that way is the first. The commit comes when
  the key comes up (or focus leaves first), once, with the entry; a canceled `keyup` commits
  nothing, as UI SDK.
- **A controlled value off the list** shows at its numeric place; the next key goes to the entry
  that way, a press to the entry nearest the pointer.
- **What carries the entry.** The value (`controller.getValue()`), both callbacks and the form
  value are the entry itself (`String(entry)`), `aria-valuetext` is the format of the entry.
  `aria-valuenow` is the thumb's native range input: the browser holds a range input's value as a
  decimal of 15 significant digits, so it is the entry to that precision (and UI SDK writes the
  input's `min` and `max` at 100 decimals at most, so a list of numbers under 1e-90 has no native
  value: Gaps).
- **An edit** (click-to-edit) is one user change: the typed number's nearest entry, one
  `onValueChange`, one `onValueCommit` (reason `imperative`; also for a slider without `steps`).

Tested by the seeded property test "any list" (`tests/storybook/slider.spec.ts`, story
`ValueList`): the review's three lists plus 18 generated (2 to 1000 entries; uniform, clustered
with gaps 10^6 apart, repeated decimal sums; magnitudes 1e-300 to 1e300, some across zero): every
entry's place, keys (the review lists walk every entry both ways), presses away from the thumb,
the exact entry in both callbacks once per change and the form value; and "the review lists, a
drag, ranges, vertical and right to left, and a controlled value off the list".

### Geometry against `origin/next`

Method: `.scratch/geom/geom.mjs` (not committed) opens each of the 15 old stories on two
production builds, `origin/next` at 7c0df6d3 and this branch after the second review's fixes
(re-run on the merged head; the same cells as before), Chrome for Testing at 1000×900, waits for `document.fonts.ready` and
800ms, and reads the bounding boxes of every slider's root, visible track (pill or row), fill,
thumbs (the old 20px thumb box or line, the new thumb), value and label. The cell is the largest
difference of x, y, width or height over the story's sliders, in px.

| Story             | Sliders | root | track | fill | thumb | thumb 2 | value | label |
| ----------------- | ------- | ---- | ----- | ---- | ----- | ------- | ----- | ----- |
| compact           | 1       | 0.00 | 0.00  | 0.00 | 0.01  | —       | 0.00  | —     |
| range             | 1       | 0.00 | 0.00  | 0.00 | 0.00  | 0.01    | 0.00  | —     |
| steps             | 2       | 0.00 | 0.00  | 0.00 | 0.01  | —       | 0.00  | —     |
| non-uniform-steps | 1       | 0.00 | 0.00  | 0.00 | 0.00  | —       | 0.00  | 0.00  |
| value-display     | 3       | 0.00 | 0.00  | 0.00 | 0.01  | —       | 0.00  | 0.00  |
| format            | 1       | 0.00 | 0.00  | 0.00 | 0.01  | —       | 0.00  | 0.00  |
| disabled          | 1       | 0.00 | 0.00  | 0.00 | 0.01  | —       | 0.00  | —     |
| default           | 1       | 0.00 | 0.00  | 0.00 | 0.00  | —       | 0.00  | 0.00  |
| default-scrubber  | 1       | 0.00 | 0.00  | 0.00 | 0.00  | —       | 0.00  | 0.00  |
| default-format    | 1       | 0.00 | 0.00  | 0.00 | 0.00  | —       | 0.00  | 0.00  |
| default-disabled  | 1       | 0.00 | 0.00  | 0.00 | 0.00  | —       | 0.00  | 0.00  |
| fixture           | 4       | 0.00 | 0.00  | 0.00 | 0.01  | —       | 0.00  | 0.00  |
| features          | 6       | 0.00 | 0.00  | 0.02 | 0.00  | 0.00    | 0.00  | 0.00  |
| min-gap           | 1       | 0.00 | 0.00  | 0.00 | 0.01  | 0.01    | 0.00  | 0.00  |
| read-only         | 1       | 0.00 | 0.00  | 0.01 | 0.00  | —       | 0.00  | 0.00  |

149 boxes, worst 0.02px. Hover states (`.scratch/geom/hover.mjs`: a mouse resting at a fraction of
the track or row for 700ms; the preview band and every visible value bubble, with its text):

| Hover state (story#slider@fraction) | Preview | Bubbles (text: largest difference) |
| ----------------------------------- | ------- | ---------------------------------- |
| compact#0@0.8                       | 0.06    | 82: 0.00                           |
| compact#0@0.1                       | 0.07    | 7: 0.00                            |
| range#0@0.5                         | 0.02    | 50: 0.00                           |
| range#0@0.95                        | 0.03    | 99: 0.00                           |
| non-uniform-steps#0@0.3             | 0.10    | 0.5 A: 0.00                        |
| value-display#2@0.7 (`tooltip`)     | 0.00    | 50: 0.00                           |
| default#0@0.9                       | 0.00    | 4: 0.00                            |
| default-scrubber#0@0.2              | 0.00    | 20%: 0.00                          |
| features#3@0.3 (`tooltip`)          | 0.00    | 50: 0.00                           |
| features#4@0.9 (`tooltip` range)    | 0.00    | 30: 0.00, 60: 0.00                 |

A 2× screenshot diff (channel difference over 24) of Features, Default, Fixture, Steps and
Non-uniform Steps differs in 0 to 54 pixels each, all on the knob's and the line's antialiased
edges: the old knob was placed by a sub-pixel `translateX`, the new one by layout.

### Drag and press measurements

One script, both production builds, the `Compact` story, Chrome for Testing: `.scratch/lag.mjs`
(not committed). It presses the thumb's center, optionally holds, then drags 160px right and back,
4px per move, one move per frame, and reads the pointer-to-thumb distance in a `ResizeObserver`
callback on every frame (after every rAF callback and layout, before paint).

| Build                    | Hold before moving | Frames | Max (px) | Mean (px) | p95 (px) | Worst frame |
| ------------------------ | ------------------ | ------ | -------- | --------- | -------- | ----------- |
| `origin/next` (33741303) | 0ms                | 162    | 19.94    | 1.28      | 3.99     | 10th        |
| this branch              | 0ms                | 163    | 1.14     | 0.58      | 1.11     | 45th        |
| `origin/next` (33741303) | 400ms              | 187    | 1.31     | 0.52      | 1.16     | 89th        |
| this branch              | 400ms              | 187    | 1.14     | 0.51      | 1.11     | 68th        |

(Three more 0ms runs: old 23.94 / 23.94 / 19.94, new 1.14 each.) The first record's "the old
thumb trailed by 24px" holds only for a drag that starts at once: the old engine treated a press on
the knob as a press on the track (its thumbs took no pointer events), sprang to the same spot, and
the running spring overrode the drag's first ~10 frames. After the spring had its time (held
400ms) the old thumb trails by at most 1.31px, which matches the reviewer's 1.14px class of
result; the new thumb is at most 1.14px (half a step is 1.17px) either way, because a press on the
knob is a drag at once (UI SDK: "grabbing a thumb off center doesn't move it").

A press on the track at 90%, held (`.scratch/press.mjs`, frames read the same way), from the
pointerdown event:

| Build                    | Travel | First move | Halfway   | Landed      |
| ------------------------ | ------ | ---------- | --------- | ----------- |
| `origin/next` (33741303) | 158.9  | 31 / 32ms  | 66ms      | 163 / 166ms |
| this branch              | 159.6  | 31 / 32ms  | 47 / 48ms | 164 / 163ms |

Both spring to the point and land within one frame of each other; the CSS curve (the generated
`moderateSpringEasing`) reaches half the travel earlier than the old JavaScript spring. The 0.7px
difference of the end point is the old engine's integer `offsetWidth` in its pointer math.

### Timings (conventions §4, "a literal timing with no token is a ratio of a token")

| What                                 | FF / old                    | Here                                                         |
| ------------------------------------ | --------------------------- | ------------------------------------------------------------ |
| Knob and compact fill travel         | `moderate` spring           | `moderateSpringDuration` / `moderateSpringEasing`            |
| Ring fade                            | `fast` spring               | `fastSpringDuration` / `fastSpringEasing` (outline color)    |
| Dots growth                          | `moderate` spring           | `moderateSpring*`                                            |
| Row fill, line, pips, text, row ring | `fast` spring               | `fastSpring*`                                                |
| Bubbles in / out                     | `fast` spring / `fast` exit | `fastSpring*` / `calc(fastExit * 1s)`, ease-out              |
| Hover value's show delay             | 100ms literal               | `calc(fastDuration * 5 / 4)` (asserted in "hover preview")   |
| Hover preview fade                   | 150ms, Motion's `easeOut`   | `calc(moderateDuration * 15 / 16)`, `ease-out`               |
| Value weight while interacting       | 100ms, Tailwind ease        | `calc(fastDuration * 5 / 4)`, `cubic-bezier(0.4, 0, 0.2, 1)` |
| Track-press spring window            | the press spring's own time | the thumb's computed transition time (the `moderate` token)  |

## What was built (implementer)

- `src/primitives/slider.ts` (seam), `src/components/slider.tsx` (one styled export, `Slider<Value>`,
  through `oncePending` on `value`), `src/styles/slider.stylex.ts`, and
  `src/motion/fluid/slider.ts` (`createSliderPointer`: the hover preview and value, the
  track-press window; a header comment says why CSS cannot). `@celados/glaze/motion/slider` now
  exports that module (map `hooks`).
- Anatomy, `track`: UI SDK's `Slider` (the row) > [`SliderValue`] > Glaze's area > `SliderControl`
  (36px band) > Glaze's pill (with the preview), hover bubble, dots > `SliderTrack` >
  `SliderIndicator` + `SliderThumb` per value (with its bubble for `tooltip`) > [`SliderValue`].
  Rows: `Slider` > `SliderControl` > hover bubble + Glaze's row > preview, pips, occluders,
  `SliderTrack` (indicator + one thumb), the text layer with the label and `SliderValue`.
- Own keys: `label`, `thumbLabels`, `showValue`, `valuePosition`, `variant`, `steps`,
  `showSteps`, `size`, `color`, `highContrast`, `hideFill`, `thumbColor`, `thumbBorderColor`,
  `trackStyles`, `styles`. Withheld: `children`.
- DOM contract: Glaze's slots `slider-label`, `slider-value-text`, `slider-value-input`,
  `slider-step`, `slider-preview`, `slider-tooltip`; attributes `data-shown`, `data-track-press`;
  inline `--glaze-slider-*` properties.
- Stories: the 15 old stories with the props they had (`size="compact"`, `valuePosition`,
  `steps`, no added visible labels; unlabeled thumbs get an `aria-label`), `MinGap` and
  `ReadOnly` back on `inputStory`; plus Vertical, Rtl, Form, Fieldset, Controller, Commit, Rail,
  NativeProps (with a "Blocked" slider, and "Swapped", whose key handler a button replaces and
  whose readout shows each handler's phase), Field, and ValueList (any JSON list and value, the
  callbacks' exact values).
- Tests: `tests/storybook/slider.spec.ts`, `tests/conformance/slider.contract.ts`
  (`checkPattern('slider')` on Compact, Range, Format, Default, Default — Scrubber and Vertical,
  each left to right and right to left; a value-list scenario), hydration pair, server-render
  cases, pending-values pair (the value now shown).
- Codemod rule for call sites that relied on the measuring: a `Slider` with none of the track-only
  props that rendered under a compact density theme gets `variant="track"` (map `variant`).

## Mutations (implementer)

Each break was made in the source, the named test run against the dev server, and the source
restored (`.scratch/mutate.py`, not committed).

| Claim                                                    | Mutation                                                              | Test                                                    | Result                                                                                                                        |
| -------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| The compact value sits at the side                       | `rootInline` direction row → column                                   | "track look: …"                                         | red                                                                                                                           |
| `right` / `bottom` draw the value after the track        | never render the trailing value                                       | "value position: …"                                     | red                                                                                                                           |
| The `tooltip` bubble shows on hover                      | hovered opacity 1 → 0                                                 | "value position: …"                                     | red                                                                                                                           |
| A plain slider is the pips row                           | every slider counts as track-only                                     | "the default look follows the props …"                  | red                                                                                                                           |
| Pips line at `12 + p(w - 24)`                            | line offset transform removed                                         | "pips: the line …"                                      | red                                                                                                                           |
| Pips fill edge at `20 + p(w - 20)`                       | the fill's end padding removed                                        | "pips: the line …"                                      | red                                                                                                                           |
| Pips fill empty at the minimum                           | the `--glaze-slider-min` term removed                                 | "pips: the line …"                                      | red                                                                                                                           |
| Pips fill exactly full at the maximum                    | its `max-width` removed                                               | "pips: the line …"                                      | red                                                                                                                           |
| Scrubber line 8px behind the edge, 9px in at the minimum | the minimum's 17px offset removed                                     | "scrubber: …"                                           | red                                                                                                                           |
| A row press maps over the whole row                      | the row's track inset 12px like the line                              | "pips: hover lights …; a press maps over the whole row" | red                                                                                                                           |
| A click opens the editor                                 | `onClick` does nothing                                                | "click-to-edit: …"                                      | red                                                                                                                           |
| Enter commits                                            | Enter cancels                                                         | "click-to-edit: …"                                      | red                                                                                                                           |
| Escape cancels                                           | Escape commits                                                        | "click-to-edit: …"                                      | red                                                                                                                           |
| Leaving the field commits                                | blur cancels                                                          | "click-to-edit: …"                                      | red                                                                                                                           |
| An edit is clamped and snapped                           | the parsed number set as is                                           | "click-to-edit: …"                                      | red                                                                                                                           |
| A mouse over the track shows the preview                 | pointer moves no longer preview                                       | "hover preview: …"                                      | red                                                                                                                           |
| A press hides the preview                                | no hide on pointerdown                                                | "hover preview: …"                                      | red                                                                                                                           |
| Never on touch                                           | the mouse-only and the not-dragging checks removed                    | touch "a finger drag …"                                 | red                                                                                                                           |
| Reduced motion drops the bubbles' lift                   | the reduced branch of the bubble's transform removed                  | "reduced motion: …"                                     | red                                                                                                                           |
| A value list snaps to its entries                        | the snap layer off                                                    | "a value list sits …"                                   | red                                                                                                                           |
| A value list sits at numeric places                      | dots at index places                                                  | "a value list sits …"                                   | red                                                                                                                           |
| Arrow keys walk to the neighbouring entry                | key reasons take the nearest entry                                    | contract "a value list: …" (LTR and RTL)                | red                                                                                                                           |
| App key and pointer handlers run before UI SDK           | handlers back on the group as Solid props (the first version's path)  | "an app key or pointer handler …"                       | red                                                                                                                           |
| A track press springs, then the drag follows             | `data-track-press` never set                                          | "a press on the track springs …"                        | red                                                                                                                           |
| Key spring timing: easing done in the first 1%           | `linear(0, 1 1%, 1)`                                                  | "a key press springs … both bounds measured"            | red                                                                                                                           |
| Key spring timing: a 2s delay                            | `transition-delay: 2s`                                                | "a key press springs …"                                 | red                                                                                                                           |
| Key spring timing: 10× duration                          | `calc(moderateSpringDuration * 10)`                                   | "a key press springs …"                                 | red                                                                                                                           |
| Track-press timing: easing done in the first 1%          | `linear(0, 1 1%, 1)`                                                  | "a press on the track springs …"                        | red                                                                                                                           |
| Track-press timing: 10× duration                         | `calc(moderateSpringDuration * 10)`                                   | "a press on the track springs …"                        | red                                                                                                                           |
| The probe reads only its own status                      | the probe's lookup back to any `role="status"`                        | `pending-values/slider.spec` (both cases)               | red                                                                                                                           |
| UI SDK's Field names a bare thumb                        | Glaze passes its own `aria-labelledby` / `aria-label` to a bare thumb | "labelling from outside: …"                             | **green**: UI SDK's Field label wins over what Glaze passes, so no Glaze line provides it; the test holds the documented path |

Second review (each break made in the source, the named test run on the dev server, the source
restored; `.scratch/mutate2.py`, `.scratch/mut3.py`, not committed):

| Claim                                                | Mutation                                                            | Test                                                      | Result                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Keys walk any list (no stuck entry)                  | Glaze's list keys off (UI SDK steps the decimal grid)               | "Slider value lists" (both)                               | red                                                                           |
| The native input holds the entry (decimal grid)      | `listStep`'s decimal grid off (the binary fallback for every list)  | "any list: …"                                             | red                                                                           |
| A press takes the entry nearest the pointer          | the press's entry from UI SDK's proposal instead of the pointer     | "any list: …"                                             | red                                                                           |
| A key commits once, when it comes up                 | no commit at `keyup`                                                | "Slider value lists" (both)                               | red                                                                           |
| An edit commits once                                 | no commit after an edit                                             | "click-to-edit: a click …", "the review lists, …"         | red                                                                           |
| Listeners are removed with the slider                | `onCleanup(detach)` removed                                         | "an updated handler prop is the one called, …"            | red                                                                           |
| The handler prop is read when the event comes        | the key handler read once at mount                                  | "an updated handler prop is the one called, …"            | red                                                                           |
| Enter and Escape in a composition belong to it       | the composition guard removed                                       | "click-to-edit under an IME: …"                           | red                                                                           |
| Move, release and cancel handlers bubble             | `onPointerMove` back among the capture listeners                    | "the app handlers of the events UI SDK acts on capture …" | red                                                                           |
| A scroll during a hover measures again               | the scroll listener on another event name                           | "hover preview: one hover measures once, …"               | red                                                                           |
| The preview fades on FF's ease                       | `ease-out` → `ease`                                                 | "hover preview: a mouse over the track …"                 | red                                                                           |
| A form reset in list mode returns to the start value | Glaze's own reset branch (removed: UI SDK proposes the start value) | "the review lists, …"                                     | green: Glaze's branch was redundant and is gone; the test holds UI SDK's path |

Two first attempts (first review) stayed green and were replaced by the mutations above: moving the app's
handlers from capture to a bubbling listener on the group (UI SDK reads `defaultPrevented` after
dispatch, so a native listener on the group cancels in either phase; what broke the first version
was Solid's delegated prop, which runs at the document after UI SDK), and removing the reduced
branch of a transform that a later style restated (that declaration is now gone). The mutations of
the first version of this record (thumb transitions, fill from start, forced colors, …) were not
rerun.

## Commands (implementer)

Second review, on this branch after merging `origin/next` (7c0df6d3), Chrome for Testing, macOS.

| Command                                                                                                                                                                                                                                                                              | Exit | Counts                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------ |
| `bun run migration:regen`                                                                                                                                                                                                                                                            | 0    | ledger 287 files (108 import the Ark/Zag layer); no slider line                                                    |
| `bun run typecheck`                                                                                                                                                                                                                                                                  | 0    | 5/5                                                                                                                |
| `bun run lint`                                                                                                                                                                                                                                                                       | 0    | warnings only; one in this component's files, the `oncePending` render callback                                    |
| `bun run test:stylex-vars`                                                                                                                                                                                                                                                           | 0    | 198 passed                                                                                                         |
| `bun run skill:check`                                                                                                                                                                                                                                                                | 0    | 78 modules                                                                                                         |
| `bunx playwright test tests/storybook/slider.spec.ts tests/conformance/slider.contract.ts tests/storybook/pending-values/` (dev; every pending-values spec)                                                                                                                          | 0    | 100 passed, 2 skipped (the leak checks, production only)                                                           |
| `bun run storybook:build`                                                                                                                                                                                                                                                            | 0    | —                                                                                                                  |
| same + `tests/storybook/pending-values.spec.ts`, `GLAZE_STORYBOOK_STATIC=true`                                                                                                                                                                                                       | 0    | 104 passed, 0 skipped                                                                                              |
| `bunx playwright test tests/storybook/slider.spec.ts --repeat-each=10` (default workers, in shards), dev                                                                                                                                                                             | 0    | 382 passed, 18 skipped, 0 failed (after the flake fixes; before them, 2 failures in the first 100: Gaps 14)        |
| same, production                                                                                                                                                                                                                                                                     | 0    | 400 passed, 0 failed                                                                                               |
| `bun run test:ssr`                                                                                                                                                                                                                                                                   | 0    | 205 passed                                                                                                         |
| `bun run test:ssr:hydration`                                                                                                                                                                                                                                                         | 0    | 20 passed                                                                                                          |
| `GLAZE_SWEEP_ONLY='^fluid-slider--' bun run test:diagnostics`                                                                                                                                                                                                                        | 0    | 25 stories, 0 findings                                                                                             |
| call sites, production: `fluid`, `fluid-controls`, `shape-sharp`, `motion-attach`, `color-picker`, `fieldset`, `read-only`, `root-provider-values`, `fluid-hover`, `fluid-hover-targets`, `foundations-status`, `editable`, `number-input`, `pin-input`, `tags-input`, `style-merge` | 0    | 169 passed                                                                                                         |
| geometry, 15 stories (above)                                                                                                                                                                                                                                                         | —    | 149 boxes, worst 0.02px                                                                                            |
| hover layout counts, production (`.scratch/geom/zz-layout.spec.ts`, CDP `LayoutCount` over 40 moves)                                                                                                                                                                                 | —    | per move: Compact 2.08 → 1.13, Default — Scrubber 2.10 → 1.18 (the frame's own layout is 1)                        |
| `git diff --name-only origin/next`                                                                                                                                                                                                                                                   | —    | the component's files, call sites and generated files as in the first record; this round touched only slider files |

## Gaps

1. **A gate self-test named Slider as its Ark example** (ban exception, from the first version):
   `scripts/stylex-interaction-lint.test.mjs` now uses `RatingGroup`; the harness should pick a
   name no component will have.
2. **Upstream draft:** a number slider's `onValueChange` / `onValueCommit` value is typed
   `number | (number[] & number)`. [upstream/slider-value-callback-type.issue.md](../upstream/slider-value-callback-type.issue.md), not filed.
3. **Probe procedure edited at the dispatcher's request:** `tests/storybook/pending-values.ts`
   now finds its own "Waiting" status by its text (`getByRole('status').filter({ hasText:
   /^Waiting / })`), so a control may render a status of its own; the slider cases show their
   value again. A shared file, edited because the review asked for it; the dispatcher may prefer a
   test marker on the probe's element.
4. **No `<label for>` to a thumb:** UI SDK generates the thumbs' input ids; its `thumbInputId`
   is internal to its Field and not a Solid prop. The paths are `label`, `aria-label`,
   `thumbLabels` and UI SDK's `Field` + `FieldLabel` (story `Field`, test "labelling from
   outside"). Glaze's own Field is still Ark and cannot label a thumb.
5. **Capability gap, `getAriaValueText`:** UI SDK's `format` sets both the shown value and the
   spoken `aria-valuetext`; a spoken text that differs from the shown one has no option.
6. **Composite hosts and native handlers (conventions §3):** UI SDK handles keys on the thumbs'
   hidden inputs and presses on the control, which take no props, so a styled host on the group
   cannot meet "the app's handler first" by merging props. The contract here, in `SliderProps`'
   JSDoc: only the handlers of events UI SDK acts on **and skips when canceled** run as capture
   listeners on the group: `onKeyDown` (a step), `onKeyUp` (the commit) and `onPointerDown` (a
   press or drag). For those, `preventDefault()` cancels UI SDK's and Glaze's handling,
   `currentTarget` is the group, `eventPhase` is capturing, and `stopPropagation()` stops the event
   before the thumb or the control (UI SDK, Glaze and every handler below never see it). The
   listeners are kept and removed with the slider, and read the prop when the event comes.
   `onPointerMove`, `onPointerUp` and `onPointerCancel` are ordinary bubbling handlers: UI SDK does
   not skip a canceled move, release or cancel of a drag (measured: `preventDefault()` on each,
   capture on the group, leaves the drag and its commit as they were), so capturing them bought
   nothing. Conventions §3 should say this for every group-hosted control: capture only what the
   engine honours a cancel on, document `stopPropagation()`'s reach, and remove the listeners.
7. **Pitfall, StyleX (the first record's Gap 8, reworded):** reproduced here: a negated call of a
   same-scope arrow inside `stylex.attrs()` (`!single() && s.fillRange`) fails the build with
   "Referenced constant is not defined"; `single() ? s.fillSingle : s.fillRange` compiles.
   Conventions §4 already says it ("no `!fn()` in a `stylex.attrs()` / `stylex.props()`
   condition"), so there is nothing new to add.
8. **Pitfall: UI SDK makes `SliderTrack` `position: relative` inline**, so a track Glaze wants
   absolute cannot be; size it in flow (margins), and give the control `display: flow-root` so the
   track's margin does not collapse through it.
9. **Pitfall: Solid 2 signal writes are seen after the update.** An edit cancelled with Escape
   moves focus to the thumb, and the field's blur ran before the cleared `editing` signal was
   visible and committed the draft. Handlers that a focus change re-enters read a plain variable.
10. **Timing ratios for the dispatcher** (conventions §4): FF's 100ms (hover value delay, value
    weight) as `calc(fastDuration * 5 / 4)` and its 150ms preview fade as
    `calc(moderateDuration * 15 / 16)`. The preview fade's easing is now FF's: FF animates it with
    `transition={{ opacity: { duration: 0.15 } }}` (`registry/radix/slider.tsx`, the hover preview
    `motion.div`), no `ease`; in FF's locked `motion-dom` 14.1.0, `animateMotionValue` starts every
    value transition from `ease: "easeOut"` and, since the transition is defined, adds no default
    one, and its WAAPI path maps `easeOut` to CSS `ease-out` (`cubic-bezier(0, 0, 0.58, 1)`, the
    same curve as its JavaScript `easeOut`). Glaze writes `ease-out` (asserted in "hover preview").
    No easing token names it; the popup and accordion styles write the same keyword.
11. **`oncePending` cannot be shown red here** (from the first version): Glaze's memo of the thumb
    count already reads `value` in a tracked scope; the helper stays by rule.
12. **Thumb count follows the value's shape** (`value ?? defaultValue`): a slider driven only by a
    `controller` renders one thumb (JSDoc of `SliderProps`).
13. **Pre-existing, not this component's:** the first record's Tabs hydration flake is fixed on
    `next` (#362, `sampleThroughHydration`). Merging `next` at f0331424 made the Accordion
    hydration spec ("the open chevron turns once …") fail every run with this branch's slider
    fixture on the page (it passed on `next` alone and with the slider fixture removed: one slow
    first frame skipped the chevron's in-between angles); `next` fixed it since (#366, the
    animation clock stepped instead of sampled) and the merge of 7c0df6d3 is green (20 passed).
14. **The reviewer's two intermittent tests** (no notes on the PR; found with `--repeat-each=10`):
    "onValueCommit runs once per drag and once per key" (1 of 50 in a dev shard: the row's line
    still springing to its last snapped place when the test read its center, so the press landed
    beside it, a track press: "71 drag, 67 track-press") and "a value list sits at its numeric
    places" (2 of 220: the knob 0.8–1.5px off). Causes: the `settled` helper polled for running
    animations at once, before the transition a change had just caused had started; and the value
    list test read the track's box once, before the font that sizes the value beside it had
    arrived. Fixes, no retries or sleeps: `settled` lets two frames pass before it polls, the
    commit test waits for the line to rest before pressing it, and the value list test waits for
    `document.fonts.ready` and reads the track at each check. After them: 382 / 400 dev runs and
    400 / 400 production runs passed (the rest skipped), 30 / 30 and 40 / 40 of the two tests.
15. **UI SDK limits a value list meets (upstream drafts, not filed):** UI SDK has no value-list
    option (the layer above stands in for one); its default `format` takes its fraction digits
    from `step` and throws `RangeError` in `Intl.NumberFormat` for a step under 1e-100 (Glaze passes
    its own format in list mode; an app's Intl options with such a list may still reach it); and it
    writes the native inputs' `min` and `max` at 100 decimals at most, so a list of numbers under
    1e-90 renders inputs whose value is 0 (the thumb, the callbacks and the form are right;
    `aria-valuenow` is not). A range input holds 15 significant digits (the browser's decimal),
    so `aria-valuenow` is an entry to that precision, never more.
16. **List mode is fixed at mount** (`steps !== undefined` when the slider mounts): a slider whose
    `steps` appears or disappears later keeps its first mode. The list's content may change.
17. **The hover session's measure** is taken on the first move and dropped on leave, press,
    window `resize` and any `scroll` (capture on the window); a container that resizes under a
    resting pointer without either keeps the old measure until the pointer leaves.
