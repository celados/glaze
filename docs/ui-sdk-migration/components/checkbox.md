# Checkbox on UI SDK

> Task 3 (2026-11-14): the look is `src/stylex/checkbox.ts` (`@celados/glaze/stylex/checkbox`,
> `checkboxStyle(options)` → one function per part (the row, square, indicator and marks, the label cell, and the group's `group`, `groupRow`, `groupSquare`, `groupLabel` and the `attachFluidGroup` layer classes) and `checkboxStyleList` (options `size`, `color`, `highContrast`, `bare`, `active`); `UPSTREAM-CHECKBOX-INDICATOR-START` stays in `src/styles/checkbox.stylex.ts`); the component imports public layers only, and
> `stories/fluid/checkbox-composed.tsx` builds it from the public layers.

<!--
Component card (plan §7.1) and, once the work is done, the component's record (conventions §12).
`bun scripts/migration-card.mjs checkbox` fills the derived parts; the dispatcher fills the rest
before dispatch; the implementer keeps it as the record and fills the sections marked
"Implementer". This is the only document a component PR writes.
-->

## Card (dispatcher)

| Field            | Value                                                    |
| ---------------- | -------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/checkbox`                                 |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/checkbox.md` |
| Twin             | Switch (a simple control)                                |
| Budget           | S (1 points, plan §7.3)                                  |
| Styled file      | `src/components/checkbox.tsx`                            |
| Style files      | `src/styles/checkbox.stylex.ts`                          |
| Motion files     | none                                                     |
| Seam to add      | `src/primitives/checkbox.ts`                             |

**Oracle** (read for what they achieve, not their structure):

- Stories: `stories/fluid/checkbox.stories.tsx`, `stories/fluid/checkbox-docs.tsx`
- Tests: `tests/storybook/form-controls.spec.ts`, `tests/storybook/root-provider-forms.spec.ts`, `tests/shape-sharp.spec.ts`, `tests/headless/e2e/tests/checkbox.spec.ts`

**Old gate entries** (dropped automatically once `map/checkbox.json` lists the export; read them
for the keys Glaze owned and why):

- `scripts/generate-machine-props-check.mjs:56: 'checkbox#Checkbox': {},`
- `scripts/generate-machine-props-check.mjs:57: 'checkbox#CheckboxItem': {},`

**Legacy ledger rows** this component's rebuild removes (each file is rebuilt, moved into your
own files, or no longer coupled; `bun run migration:regen` drops its line):

- `src/components/checkbox.tsx`
- `src/styles/checkbox.stylex.ts`

**Legacy-layer files that stay** until Phase 5 (the headless layer, `src/headless/**`,
`tests/headless/**`): do not edit or remove them; their ledger lines stay.

- `tests/headless/e2e/app/demos/checkbox.tsx`
- `tests/headless/e2e/tests/checkbox.spec.ts`
- `tests/headless/unit/checkbox-indicator.test.tsx`
- `tests/headless/unit/checkbox.test.tsx`

**Call sites** to update (library files in `src/`, patterns, stories, examples; each imports
the styled module or its headless component):

- `examples/studio/src/pages/auth.tsx`
- `examples/studio/src/pages/home.tsx`
- `examples/studio/src/task-dialogs.tsx`
- `examples/studio/src/task-list.tsx`
- `examples/studio/src/task-sheet.tsx`
- `examples/studio/src/team-dialogs.tsx`
- `patterns/blocks/availability-scheduler/index.tsx`
- `patterns/blocks/data-table/index.tsx`
- `patterns/blocks/signup-form/index.tsx`
- `stories/fluid/checkbox-docs.tsx`
- `stories/fluid/form-controls-cases.tsx`
- `stories/fluid/root-provider-forms-cases.tsx`
- `stories/foundations/app-tokens.stories.tsx`
- `stories/foundations/color.stories.tsx`
- `stories/previews/fluid-fixture-forms.tsx`
- `stories/previews/fluid-fixture.tsx`
- `stories/previews/foundations-form-preview.tsx`

**Depends on / used by** (library components, with their rebuilt state, for the dispatcher's
order of work). A library component that composes this one is rebuilt on the seam in the same PR
when its coupling is small, or reported for the dispatcher to order; never kept working on a
private copy of the old mechanism.

This component composes:

- none

Composed by:

- none

**Known traps** (from decisions.md and pitfalls.md): `oncePending` on every root with a controlled input; no `!fn()` in a `stylex.props()` condition; forced colors drop `box-shadow`; a control in a disabling `<fieldset>` is disabled natively (Field Gaps 6).

**Layout-changing props** to answer (conventions §6): see "Layout-changing props" below.

## Decisions (implementer)

- **UI SDK's model.** Exports: `Checkbox` (UI SDK's `Checkbox`, the `<button role="checkbox">`
  square), `CheckboxGroup` (UI SDK's `CheckboxGroup`, generic over `T`), `CheckboxItem` (UI SDK's
  `Checkbox` in a Glaze group row), `createCheckboxController`, `createCheckboxGroupController` and
  the state, reason and controller types. Gone: `CheckboxRootProvider`, `useCheckbox`, `useCheckboxGroup`,
  `useCheckboxContext`, `useCheckboxGroupContext` (mechanism; `controller` replaces them) and
  `CheckboxGroup checkedIndices` (the group now reads each row's checked state; rows carry a
  `value` and the group `value` / `defaultValue`, UI SDK's group model).
- **Content ownership (conventions §5), consistent with Switch.** The square has no content of
  its own: `children` withheld, Glaze renders UI SDK's `CheckboxIndicator` with the tick and the
  dash. A label beside it is a row Glaze designs through the data prop `label`, as Switch's
  `label`. No `description` data prop: Switch has none, and a described checkbox is a `Field`
  (`orientation="horizontal"`, `FieldLabel`, `FieldDescription`), which names and describes it
  through UI SDK. `CheckboxItem` takes `label` (required) and `index`; `children` withheld.
  `CheckboxGroup` keeps `children` (a region the app fills with rows).
- **Field.** UI SDK's checkbox joins UI SDK's Field itself (name, `for`, `aria-describedby`,
  `aria-invalid`, `disabled`, the label's required mark); nothing of Glaze's is read. The bare
  square is not a box control, so it draws no control frame; it reads the field's hover
  (`:is([data-slot="field"]:hover *)`), and beside a label and a message in a horizontal field
  it sits 2px down so it centers on the label's line (`(bodyLine - checkSquare) / 2`, the old
  `marginBlockStart: 2`).
- **Choice cards (Field Deferred 3), Field-owned.** A `FieldLabel` around a whole horizontal
  `Field` (UI SDK's "label wrapping a field") is the card and the **only** `<label>`: HTML forbids
  a label inside a label and allows only phrasing content in one, so the field's own `FieldLabel`
  (the title) renders as a `<span>` through UI SDK's `render` without `for`, and the `Field`,
  `FieldDescription` and `FieldError` inside render as `<span>`s (story helpers `asSpan`,
  `asTitle`). UI SDK still names the checkbox with the title (`aria-labelledby`: the name is
  "Email digest") and describes it with the description or error. The card's frame is Field's
  `choiceCardStyles.card` (`src/styles/choice-card.stylex.ts`, in Field's DOM contract `files`),
  composed by `FieldLabel`, generic over the choice control (`aria-checked`, `:focus-visible`,
  Field's `data-slot="field"`), so RadioGroup and Switch reuse it; Field imports nothing of
  Checkbox's. The card's full width, pointer and fades stay conditions in Field's label recipe
  (StyleX replaces a property whole, Gaps 1). Looks equal the old build ("Look acceptance" below): checked
  strengthens the border, **mixed keeps the rest border** (the old card keyed on `checked` only;
  the first port strengthened it for mixed too), invalid keeps the title in the foreground
  (**D1**, dispatcher: Field's label recipe exempts a card's title from the invalid colour),
  disabled leaves the frame alone. Enter toggles the square in a card (old `toggleOnEnterInCard`,
  chained after the app's `onKeyDown`, skipped when it calls `preventDefault()`); hovering the
  card lights the square through the square's own `:hover` (a label's hover reaches its control).
- **Disabled dimming: each visual element once.** The rule (Field's contract, "Disabled
  dimming"): the field never dims its root; Field's text parts dim themselves (0.5); a choice
  control dims its own box by composing Field's `choiceControlStyles.dim`: 0.5 alone, **0.25
  inside a disabled field** (the old FieldRoot 0.5 × Checkbox 0.5, written as one value); a
  card's frame is never dimmed. The first port's disabled card box was 0.5 (236 differing pixels
  in the box, max channel 57); now it equals the baseline (max channel 1). The same rule applies
  to a bare square in a disabled non-card field (`InField`'s "Join the beta": 0.5 → 0.25, 52
  pixels, max channel 7, against the reviewed head). Labeled rows and group rows dim as one
  element (0.5), unchanged.
- **Motion in CSS.** The tick and dash draw along `pathLength="1"` with `stroke-dashoffset`:
  draw `motion.fastDuration` ease-out (FF 0.08s), erase `calc(fastExit * 2s / 3)` ease-in (FF
  0.04s, a ratio of the `fast` exit token), on UI SDK's indicator `data-starting-style` /
  `data-ending-style` and `data-indeterminate`. With UI SDK 0.1.0-beta.26 the draw starts
  promptly without the [starting duration override](../upstream/checkbox-indicator-starting-style.issue.md).
  Colour fades are
  `motion.colorFade`. No JavaScript tween; `attachFluidCheck` is no longer used by Checkbox.
- **The group's fluid layers stay Glaze motion.** `src/motion/fluid/group.ts` (not Ark; shared
  with the Ark RadioGroup) paints merged checked backgrounds, the travelling highlight and the
  ring, and moves focus with arrows/Home/End. Rows register `(index, checked)` from UI SDK's
  `children(state)` in an effect; the group sets the selection from them.
- **Two controllers in the module.** The seam and the styled module re-export
  `createCheckboxController` and `createCheckboxGroupController` with their types; the map lists
  both under `controller` (a list since #368), so the SDK props gate checks each, the group's at
  `'mon' | 'tue' | 'wed'` too.
- **`size`** is a Glaze key on `Checkbox`, as on Switch (the old Checkbox had none; the group did).

## Requirements (implementer)

| #   | Requirement (from the old component)                                                                                                                                 | Class               | How it is met on UI SDK                                                                          | Test                                                                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | 16px square (14 compact), 1.5px border, `min(checkRadius, round)` corner                                                                                             | experience          | `checkboxStyles.square` on UI SDK's button                                                       | spec "the square…"; shape-sharp "checkbox corner"; geometry table                                                                                                                 |
| R2  | Checked: border clears, brand fill (bare: tinted), tick in the contrast colour                                                                                       | experience          | `[data-checked]` / `[data-indeterminate]`                                                        | spec "the square…"; geometry table (colours)                                                                                                                                      |
| R3  | Mixed draws a dash; a press checks it                                                                                                                                | experience          | indicator `data-indeterminate`; dash / tick paths                                                | spec "a mixed box…"; contract "Space on a mixed…"                                                                                                                                 |
| R4  | Tick draws 0.08s ease-out, erases 0.04s ease-in, then leaves                                                                                                         | experience (motion) | CSS on the indicator's starting/ending style, tokens + ratio                                     | spec "the tick draws… starting promptly", "the tick erases… (5× tempo)" (clock stepped: duration = token, pose at 0/25/50/75/100%; start ≤ 150ms, one transition, none cancelled) |
| R5  | An already-checked box paints drawn (no draw on load or hydration)                                                                                                   | experience (motion) | UI SDK sets no starting style at mount                                                           | spec "an already-checked box…"; hydration "the server HTML shows…"                                                                                                                |
| R6  | Labeled row: whole row toggles, hover fill, text lights and turns semibold without shifting; no checked tint (2026-12-09: checked is not selected)                   | experience          | `checkboxStyles.row`, `labelCell` (bold ghost), `:has()` / sibling selectors                     | spec "a labeled row toggles…"; geometry table (hover, check)                                                                                                                      |
| R7  | Row keyboard ring (1px focus colour, 1px out); none after a pointer press                                                                                            | experience          | `:has(> :focus-visible)` outline                                                                 | spec "keyboard focus rings the row…"                                                                                                                                              |
| R8  | Bare square: own hover, field / card hover light it; disabled / invalid stay put; checked shows its border on hover                                                  | experience          | exclusive `bare` border states                                                                   | spec "a bare square darkens…", "in a Field…", "hovering anywhere…"                                                                                                                |
| R9  | Bare square rings itself; in a choice card the card rings                                                                                                            | experience          | `bare` outline, off under a card                                                                 | spec "render as a bordered block…"; geometry (tab)                                                                                                                                |
| R10 | Disabled: 0.5 opacity (0.25 in a disabled field), no pointer, out of the tab order                                                                                   | experience          | Field's `choiceControlStyles.dim`, UI SDK `disabled`                                             | spec "disabled: faded…", "an invalid card keeps… 0.25…"; contract "a disabled checkbox…"                                                                                          |
| R11 | Disabled `<fieldset>` disables and dims (Field Gaps 6: lost on `next`)                                                                                               | experience          | UI SDK reads the fieldset; `data-disabled` dims                                                  | spec "a disabled <fieldset>…"                                                                                                                                                     |
| R12 | Read-only: focusable, never changes                                                                                                                                  | experience          | UI SDK `readOnly`                                                                                | contract "a read-only checkbox…"; spec "disabled… read-only…"                                                                                                                     |
| R13 | Form: name/value, unchecked and mixed submit nothing, required, reset, `form`                                                                                        | experience          | UI SDK's hidden input                                                                            | spec "form…"; contract "Enter submits…"; hydration form test                                                                                                                      |
| R14 | Enter submits, never toggles (except in a choice card)                                                                                                               | experience          | UI SDK; Glaze's card handler                                                                     | contract "Enter never toggles", "in a choice card…"                                                                                                                               |
| R15 | Choice cards (Field R37): one label, frame, hover, focus ring, checked border (not mixed), invalid, disabled                                                         | experience          | Field's `choiceCardStyles.card` composed by `FieldLabel`; title a `<span>` through `render`      | spec "choice cards" (5); hydration "a choice card…"; baseline (field run)                                                                                                         |
| R16 | In a Field: named, described, invalid red border, required mark, disabled                                                                                            | experience          | UI SDK Field                                                                                     | spec "in a Field…"                                                                                                                                                                |
| R17 | Square beside a label and message centers on the label line                                                                                                          | experience (layout) | `bare` margin under the field's row-with-message selector                                        | field.spec "orientation: …" (centers on the line)                                                                                                                                 |
| R18 | Group: merged checked backgrounds, travelling highlight, ring, arrows/Home/End                                                                                       | experience          | Glaze fluid group on UI SDK's group                                                              | spec "group" (4)                                                                                                                                                                  |
| R19 | Group value / parent "select all" mixed                                                                                                                              | experience          | UI SDK `value`, `parent`, `allValues`                                                            | spec "a parent row…", "a controlled value…"; contract parent scenario; hydration                                                                                                  |
| R20 | App native attributes and handlers land on the control; `preventDefault()` stops the toggle                                                                          | experience (API)    | props spread on UI SDK's checkbox; Glaze's handler chained after                                 | spec "native attributes…" (click and Space)                                                                                                                                       |
| R21 | `styles` / `class` / `style` merge                                                                                                                                   | experience (API)    | `withStyleX`                                                                                     | spec "a dynamic styles value…"                                                                                                                                                    |
| R22 | Forced colours: edge, marks and focus ring survive                                                                                                                   | experience          | system colours, outlines                                                                         | spec "in forced colors"                                                                                                                                                           |
| R23 | RTL                                                                                                                                                                  | experience          | logical flex                                                                                     | spec "right to left…"                                                                                                                                                             |
| R24 | No leaks                                                                                                                                                             | experience          | UI SDK owns the parts                                                                            | spec leak + positive control (production)                                                                                                                                         |
| R25 | Controlled `checked` / group `value` pending                                                                                                                         | experience          | `oncePending` on `Checkbox`, `CheckboxGroup`, `CheckboxItem`                                     | pending-values (production)                                                                                                                                                       |
| M1  | `CheckboxRootProvider`, `useCheckbox*`, contexts                                                                                                                     | mechanism           | dropped: `controller`                                                                            | spec "controller…"                                                                                                                                                                |
| M2  | `ids.hiddenInput`, `aria-label` routed to the hidden input                                                                                                           | mechanism           | dropped: `id` and ARIA land on the button                                                        | contract                                                                                                                                                                          |
| M3  | `checkedIndices` on the group                                                                                                                                        | mechanism           | dropped: rows report their state                                                                 | spec "group"                                                                                                                                                                      |
| M4  | `invalid`, `maxSelectedValues` (Ark machine props)                                                                                                                   | mechanism           | dropped: Field `invalid`; cancel in `onValueChange`                                              | —                                                                                                                                                                                 |
| D1  | An invalid choice card's title in the foreground colour                                                                                                              | experience          | met (dispatcher's decision): Field's label recipe exempts a card's title from the invalid colour | spec "an invalid card keeps its title in the text colour…"                                                                                                                        |
| R26 | Group matrix (Field contract): disabled, read-only on the group and an item; invalid, required on the group; submission, reset, disabled `<fieldset>`                | experience          | UI SDK's group; Glaze forwards every key                                                         | spec "the group matrix…" (story `GroupForm`)                                                                                                                                      |
| R27 | Checked, mixed and unchecked change into each other with no run-back: the leaving mark only erases, the arriving one only draws, going to mixed never shows the tick | experience (motion) | the marks' offsets per state; the starting pose at once (`UPSTREAM-CHECKBOX-INDICATOR-START`)    | spec "checked, mixed and unchecked change into each other on every frame…" (`sampleTransitionFrames`, 5× tempo; story `Controller`, buttons Check / Mix / Clear from outside)     |

## Layout-changing props

| Prop                                  | Answer                                                                        | Test                        |
| ------------------------------------- | ----------------------------------------------------------------------------- | --------------------------- |
| `label`                               | a `<label>` row around the square (the row's geometry); none: the bare square | geometry table; spec        |
| `size`                                | a size theme on the row (bare: on the square)                                 | (theme mechanism)           |
| `Field orientation` around the square | the field's grid; the square centers on the label line beside a message       | field.spec "orientation: …" |
| `FieldLabel` around a `Field`         | the choice card                                                               | spec "choice cards"         |
| `render`                              | the host element changes; Glaze's class and style follow                      | spec "native attributes…"   |
| `CheckboxIndicator keepMounted`       | not exposed (the indicator is Glaze's content)                                | —                           |

## Look acceptance (implementer)

`bun run compare:baseline` with `tests/baseline/checkbox.baseline.ts`, in two runs: the tool takes
one base and one story prefix per run, and Checkbox's own stories and the Field stories this PR
rebuilt have different bases. It replaces the hand matrix of the earlier rounds (which missed
the mixed card's border once).

**Run 1: Checkbox's own stories** against the merge base with `origin/next` (ef7d07db, the tool's
default after merging `next`; Checkbox is still Ark there), LTR and RTL. Run twice: exit 0 both
times, the same table (the second run's header adds "with uncommitted changes": this record was
being edited).

| Base story → head story       | States                                                                         | Readings | Part matches | Max box Δ (px) | Property diffs | Pixel diffs | Accepted | Result |
| ----------------------------- | ------------------------------------------------------------------------------ | -------- | ------------ | -------------- | -------------- | ----------- | -------- | ------ |
| bare → bare                   | rest, toggled, hover box×4, press box×4, focus target×4                        | 112      | 640          | 0.00           | 2360           | 0           | 2360     | match  |
| basic → basic                 | rest, toggled, hover box×3, press box×3, hover row×2, focus row×2, press row×2 | 112      | 1448         | 248.00         | 1500           | 724         | 2224     | match  |
| fixture → fixture             | rest, toggled, hover box×3, press box×3, hover row×2, focus row×2, press row×2 | 112      | 1672         | 248.00         | 1836           | 836         | 2672     | match  |
| group-value → group-value     | rest, toggled, hover box×2, press box×2, hover row×2, focus row×2, press row×2 | 96       | 680          | 43.55          | 732            | 340         | 1072     | match  |
| machine-props → indeterminate | rest, toggled, hover box, press box, hover row, focus row, press row           | 56       | 224          | 98.28          | 256            | 112         | 368      | match  |
| root-provider → controller    | rest, toggled, hover box, press box, hover row, focus row, press row           | 56       | 176          | 266.36         | 208            | 116         | 324      | match  |
| standalone → standalone       | rest, toggled, hover box×4, press box×4, hover row×3, focus row×3, press row×3 | 152      | 2000         | 100.47         | 2136           | 1000        | 3136     | match  |

**Accepted differences**:

| Part   | Property        | Where                         | Matched | Reason                                                                                                                                                          |
| ------ | --------------- | ----------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| box    | border          | everywhere                    | 2192    | the old square drew its border on a layer inside the control; the checkbox button draws its own (its pixels are compared)                                       |
| box    | borderRadius    | everywhere                    | 2192    | the old square's corner was its layer's; the checkbox button has its own (its pixels are compared)                                                              |
| tick   | strokeDasharray | everywhere                    | 816     | at rest the old JavaScript draw left the dash pattern 1 0, the CSS draw keeps 1 1 at offset 0: both a whole stroke (its pixels are compared)                    |
| dash   | strokeDasharray | everywhere                    | 280     | at rest the old JavaScript draw left the dash pattern 1 0, the CSS draw keeps 1 1 at offset 0: both a whole stroke (its pixels are compared)                    |
| box    | backgroundColor | everywhere                    | 224     | an unchecked square's tint was its layer's; the checkbox button paints it (its pixels are compared)                                                             |
| box    | outline         | focus target*                 | 24      | the focus ring was drawn by the old square's layer; the checkbox button draws it as its outline (its pixels are compared)                                       |
| target | display         | fluid-checkbox--bare          | 416     | the focus probe: the old root around the square against the checkbox button itself, which the box part compares                                                 |
| target | border          | fluid-checkbox--bare          | 416     | the focus probe: the old root around the square against the checkbox button itself, which the box part compares                                                 |
| target | backgroundColor | fluid-checkbox--bare          | 224     | the focus probe: the old root around the square against the checkbox button itself, which the box part compares                                                 |
| row    | pixels          | fluid-checkbox--root-provider | 56      | the controller story's new button row (Mix, Clear from outside) starts inside the 4px margin under the row's clip; the row's box, square and label are compared |
| box    | box             | */rtl                         | 888     | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| box    | pixels          | */rtl                         | 888     | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| label  | box             | */rtl                         | 888     | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| label  | pixels          | */rtl                         | 888     | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| tick   | box             | */rtl                         | 344     | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| tick   | pixels          | */rtl                         | 344     | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| dash   | box             | */rtl                         | 92      | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| dash   | pixels          | */rtl                         | 92      | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| row    | box             | */rtl                         | 32      | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |
| row    | pixels          | */rtl                         | 860     | the old root pinned dir="ltr" and never mirrored under a right-to-left document; the rebuild mirrors (the square leads from the right)                          |

**Result: matches the baseline.**

**Run 2: the choice cards, the horizontal field and the nested fieldset** against
`baseline/checkbox-card-states` (941f0977): f0331424 (the first parent of PR #359's merge, the
build before Field's rebuild parked these stories) plus one baseline-only story,
`fluid-field-parts--card-states`, a choice card per state (plain, mixed, invalid, disabled,
read-only) with the rebuild's texts, as the old build had no mixed or read-only card. The ref is
pushed to `origin` for reviewers; it is never merged. Command:
`GLAZE_BASELINE_RUN=field bun run compare:baseline -- --component checkbox --base baseline/checkbox-card-states --out .scratch/baseline/checkbox-field`
(exit 0). No pixel difference in any state.

| Base story → head story           | States                                                                                            | Readings | Part matches | Max box Δ (px) | Property diffs | Pixel diffs | Accepted | Result |
| --------------------------------- | ------------------------------------------------------------------------------------------------- | -------- | ------------ | -------------- | -------------- | ----------- | -------- | ------ |
| card-states → choice-card-states  | rest, toggled, hover box×5, press box×5, focus target×5, hover card×2, focus card×2, press card×2 | 92       | 2028         | 280.41         | 3004           | 0           | 3004     | match  |
| choice-cards → choice-cards       | rest, toggled, hover box×3, press box×3, focus target×3, hover card×2, focus card×2, press card×2 | 68       | 784          | 235.77         | 1092           | 0           | 1092     | match  |
| nested-fieldset → nested-fieldset | rest, hover box×2, press box×2, hover row×2, focus row×2, press row×2                             | 44       | 264          | 0.00           | 176            | 0           | 176      | match  |
| orientation → orientation         | rest, hover box×2, press box×2, focus target×2                                                    | 28       | 56           | 0.00           | 232            | 0           | 232      | match  |

**Accepted differences**:

| Part   | Property        | Where                | Matched | Reason                                                                                                                                                                          |
| ------ | --------------- | -------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| box    | border          | everywhere           | 764     | the old square drew its border on a layer inside the control; the checkbox button draws its own (its pixels are compared)                                                       |
| box    | borderRadius    | everywhere           | 764     | the old square's corner was its layer's; the checkbox button has its own (its pixels are compared)                                                                              |
| tick   | strokeDasharray | everywhere           | 244     | at rest the old JavaScript draw left the dash pattern 1 0, the CSS draw keeps 1 1 at offset 0: both a whole stroke (its pixels are compared)                                    |
| dash   | strokeDasharray | everywhere           | 88      | at rest the old JavaScript draw left the dash pattern 1 0, the CSS draw keeps 1 1 at offset 0: both a whole stroke (its pixels are compared)                                    |
| box    | backgroundColor | everywhere           | 332     | an unchecked square's tint was its layer's; the checkbox button paints it (its pixels are compared)                                                                             |
| box    | outline         | focus target*        | 8       | the focus ring was drawn by the old square's layer; the checkbox button draws it as its outline (its pixels are compared)                                                       |
| target | display         | fluid-field-parts--* | 676     | the focus probe: the old root around the square against the checkbox button itself, which the box part compares                                                                 |
| target | border          | fluid-field-parts--* | 676     | the focus probe: the old root around the square against the checkbox button itself, which the box part compares                                                                 |
| target | backgroundColor | fluid-field-parts--* | 332     | the focus probe: the old root around the square against the checkbox button itself, which the box part compares                                                                 |
| title  | box             | everywhere           | 620     | the old title was a block as wide as the card's text column; the new one is UI SDK's FieldLabel rendered as a span, as wide as its text: same position, height, type and pixels |

**Base stories not compared**:

- `fluid-field-parts--errors-array`: Field's own story, with no checkbox (Field's record compares it)
- `fluid-field-parts--file`: Field's own story, with no checkbox (Field's record compares it)
- `fluid-field-parts--invalid-focus`: Field's own story, with no checkbox (Field's record compares it)
- `fluid-field-parts--number-stepper`: Field's own story, with no checkbox (Field's record compares it)
- `fluid-field-parts--text`: Field's own story, with no checkbox (Field's record compares it)
- `fluid-field-parts--textarea`: Field's own story, with no checkbox (Field's record compares it)

**Result: matches the baseline.**

## What was built (implementer)

- `src/primitives/checkbox.ts` (seam), `src/components/checkbox.tsx`, `src/styles/checkbox.stylex.ts`
  (no longer imports the legacy `field.stylex.ts`; `cardMarker` deleted there, the legacy file's
  importer list updated).
- `stories/fluid/checkbox.stories.tsx`, `checkbox-cases.tsx` (Indeterminate, States, InField,
  ChoiceCards, Form, OutsideLabels, Controller, GroupValue, GroupParent, Rtl, NativeProps).
- `tests/storybook/checkbox.spec.ts`, `tests/conformance/checkbox.contract.ts`
  (`checkPattern('checkbox')` on four stories), hydration pair, pending-values pair.
- `map/checkbox.json` (withheld: `children` on `Checkbox` and `CheckboxItem`; exempt: `ssr`),
  `dom-contract/checkbox.json` (composes `field`; Glaze rows: the label row, group row
  `data-fluid-hover-index`, group layers `data-fluid-*`, marks `data-mark`, the card).
- `src/styles/choice-card.stylex.ts` (Field's, in its DOM contract `files`): `choiceCardStyles.card`
  and `choiceControlStyles.dim`. `src/components/field.tsx`: `FieldLabel` composes the card
  (JSDoc: the card and its title). `src/styles/field-parts.stylex.ts`: the label's width, cursor
  and transition under `:has(> [data-slot="field"])`, and the card title's exemption from the
  invalid colour. Field's record: "Contract for controls in a Field" extended (choice controls,
  dimming, card anatomy, group labels, the group acceptance matrix).
- Stories `ChoiceCardStates` (one card per state) and `GroupForm` (the group matrix); hydration
  fixture and spec: a choice card (one label in the server HTML; name and description before and
  after hydration; title and description presses).
- Upstream drafts `checkbox-indicator-starting-style` and `checkpattern-checkbox-group-hidden-input`,
  both reproduced on raw UI SDK (`.scratch/raw/`, two runs each).
- Field's stories/tests un-parked: `stories/fluid/field-cases.tsx` (Orientation: Checkbox in
  Remember me / Newsletter; NestedFieldset: `Checkbox label=…` rows as at the baseline),
  `tests/storybook/field.spec.ts` (those two tests read the checkboxes).
- Call sites: patterns availability-scheduler (group `value`, rows `value`), signup-form
  (`onCheckedChange(checked)`), data-table (unchanged source, verified); examples task-list,
  task-sheet; stories checkbox-docs, fluid-fixture (group `value`), fluid-fixture-forms,
  foundations-form-preview. Removed my blocks from `form-controls-cases.tsx`,
  `root-provider-forms-cases.tsx`, `form-controls.spec.ts`, `root-provider-forms.spec.ts`,
  `verification/fluid/semantics-forms.ts`, `semantics-lists.ts` (moved into my spec);
  `tests/shape-sharp.spec.ts` reads the square by slot.
- `scripts/stylex-interaction-lint.test.mjs`: unchanged from `next`, whose `no-setter-callback`
  cases read the rebuilt list (#368), so this PR no longer edits it.
- `tests/baseline/checkbox.baseline.ts`: the look comparison's spec, two runs ("Look
  acceptance").

## Mutations (implementer)

Each claim broken on purpose, its test run, then restored (dev server unless noted).

| Claim                                                   | Mutation                                                               | Test                                      | Result                                                                                                          |
| ------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| R20 app handlers first; `preventDefault()` stops        | Glaze's `onKeyDown` replaces the app's                                 | spec "native attributes…"                 | red                                                                                                             |
| R14 Enter toggles in a card                             | the card handler no longer clicks                                      | contract "in a choice card…"              | red                                                                                                             |
| R6 checked text in the foreground                       | the checked colour rule removed                                        | spec "a labeled row toggles…"             | red                                                                                                             |
| R8/R16 invalid unchecked keeps its red border           | both `invalidOff` rules removed                                        | spec "in a Field…"                        | red                                                                                                             |
| R8 field hover lights the square                        | the checked square's field-hover rule removed                          | spec "in a Field…"                        | red                                                                                                             |
| R8 disabled square stays put on a hovered card/field    | `onLit` no longer excludes `[data-disabled]`                           | spec "hovering anywhere…"                 | red                                                                                                             |
| R8 card hover lights the square                         | `cardHover` rule removed                                               | spec "hovering anywhere…"                 | green: the rule was redundant (a label's hover matches its control's `:hover`); removed from the code           |
| R8 disabled bare square ignores its own hover           | `offLit` no longer excludes `[data-disabled]`                          | spec "a bare square darkens…"             | green: `pointer-events: none` already prevents `:hover`; the exclusion stays for the field hover (row above)    |
| R9 the card rings on keyboard focus                     | the card's focus `box-shadow` removed                                  | spec "render as a bordered block…"        | red                                                                                                             |
| R11 a disabling fieldset dims                           | `[data-disabled]` opacity removed from the bare square                 | spec "a disabled <fieldset>…"             | red                                                                                                             |
| R18 merged checked backgrounds                          | the group no longer sets the selection                                 | spec "contiguous checked rows merge…"     | red                                                                                                             |
| R18 arrows move focus between rows                      | `keyboard: false`                                                      | spec "FF CheckboxGroup…"                  | red                                                                                                             |
| R7 the row's keyboard ring                              | the row's focus outline removed                                        | spec "keyboard focus rings the row…"      | red                                                                                                             |
| R3 mixed draws the dash                                 | the dash's drawn offset removed                                        | spec "a mixed box draws the dash…"        | red                                                                                                             |
| R17 the square centers on the label line                | the 2px inset beside a message removed                                 | field.spec "orientation: …"               | red                                                                                                             |
| R25 pending group value                                 | `oncePending` removed from `CheckboxGroup` (production build)          | pending-values `checkbox-group`           | green: the `GroupContext` provider absorbs the read (conventions §2, as Tabs); the helper stays, no test forced |
| R5 an already-checked box is drawn from the first frame | — (UI SDK sets no starting style at mount; Glaze has no code to break) | spec "an already-checked box…"; hydration | not mutated                                                                                                     |
| R24 no leaks                                            | positive control (a held element)                                      | spec "the leak check sees…" (production)  | counts 4                                                                                                        |

Review round (dev server, each mutation applied, its test run, the file restored; `.scratch/mutate.py`):

| Claim                                                 | Mutation                                                 | Test                                      | Result                                                                               |
| ----------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------ |
| 1 one label per card                                  | the title without `render` (a nested `<label>`)          | spec "one label per card…"                | red (`label label` count 1)                                                          |
| 1 one label per card (server)                         | the same in the hydration fixture                        | hydration "a choice card…"                | red (2 `<label>` in the server HTML)                                                 |
| 1 phrasing content only                               | the card's `Field` renders its `<div>`                   | spec "one label per card…"                | red                                                                                  |
| 2 D1 title in the foreground                          | the invalid label colour without the card exemption      | spec "an invalid card keeps…"             | red (`rgb(206, 44, 49)`)                                                             |
| 3 box 0.25 in a disabled field                        | `disabledInField` 0.5 (the reviewed head's look)         | same                                      | red                                                                                  |
| 3 each element dimmed once                            | Field's root also takes 0.5 while disabled               | same                                      | red (field opacity 0.5)                                                              |
| 5 mixed keeps the rest border                         | the checked border keyed on `aria-checked` true or mixed | spec "…a mixed one keeps the rest border" | red                                                                                  |
| 5 the card rings on keyboard focus (generic selector) | the card's focus `box-shadow` removed                    | spec "render as a bordered block…"        | red                                                                                  |
| 4 draw lasts `fastDuration`                           | draw `0s` (too fast)                                     | spec "the tick draws…"                    | red (no transition run)                                                              |
| 4 draw lasts `fastDuration`                           | draw ×10                                                 | same                                      | red (800 ≠ 80)                                                                       |
| 4 draw from erased, never reversed                    | the starting pose's `0s` removed                         | same                                      | red (1 cancelled transition)                                                         |
| 4 draw starts promptly                                | `transition-delay: 200ms` on the tick                    | same                                      | red (the delayed transition is cancelled once; the start bound counts the delay too) |
| 4 erase lasts ⅔ `fastExit`                            | erase `0s`                                               | spec "the tick erases… (5× tempo)"        | red (no transition to step)                                                          |
| 4 erase lasts ⅔ `fastExit`                            | erase ×10                                                | same                                      | red (2000 ≠ 200)                                                                     |
| 6 group `disabled`                                    | `CheckboxGroup` withholds `disabled`                     | spec "the group matrix…"                  | red                                                                                  |
| 6 group `readOnly`                                    | `CheckboxGroup` withholds `readOnly`                     | same                                      | red                                                                                  |
| 6 group submission                                    | `CheckboxGroup` withholds `name`                         | same                                      | red (`nothing`)                                                                      |
| 6 a disabled group row dims                           | the group row's disabled opacity removed                 | same                                      | red                                                                                  |

Adopting #368 (dev server, each mutation applied, its test run, the file restored):

| Claim                                   | Mutation                                                                     | Test                                           | Result                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------- |
| R27 going to mixed never shows the tick | `[data-indeterminate]` removed from the tick's hidden states                 | spec "…change into each other on every frame…" | red (the tick rests drawn while mixed)                               |
| R27 no run-back                         | both `starting` `0s` durations removed (`UPSTREAM-CHECKBOX-INDICATOR-START`) | same                                           | red (frame 5 moves away from 0: the tick starts erasing, then draws) |

## Commands (implementer)

Adopting #368 (merge of `origin/next` at ef7d07db; Chrome for Testing, macOS; head 640f068e plus
this record):

| Command                                                                                                                                                 | Exit | Counts                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------- |
| `bun run migration:regen`                                                                                                                               | 0    | ledger 283 files (unchanged by this round)                                |
| `bun run typecheck`                                                                                                                                     | 0    | 5/5 programs                                                              |
| `bun run lint`                                                                                                                                          | 0    | 11 rebuilt components, format clean                                       |
| `bun run test:stylex-vars`                                                                                                                              | 0    | 220 passed, 0 failed                                                      |
| `bun run skill:check`                                                                                                                                   | 0    | 78 modules                                                                |
| dev: checkbox spec + contract + pending-values, field spec + contract + pending-values                                                                  | 0    | 98 passed, 4 skipped (production-only leak checks)                        |
| dev: the new every-frame test and the controller tests, `--repeat-each 3`                                                                               | 0    | 9 passed                                                                  |
| `bun run storybook:build`                                                                                                                               | 0    | —                                                                         |
| production: the same six files + `pending-values.spec.ts`                                                                                               | 0    | 104 passed                                                                |
| `bun run test:ssr`                                                                                                                                      | 0    | 206 passed                                                                |
| `bun run test:ssr:hydration`                                                                                                                            | 0    | 25 passed                                                                 |
| `GLAZE_SWEEP_ONLY='^fluid-checkbox--' bun run test:diagnostics`                                                                                         | 0    | 17 stories, 0 findings                                                    |
| `GLAZE_SWEEP_ONLY='^fluid-field--' bun run test:diagnostics`                                                                                            | 0    | 22 stories, 0 findings                                                    |
| patterns (availability-scheduler, data-table, signup-form) + `tests/system-themes.spec.ts` (dev)                                                        | 0    | 10 passed (1 + 2 + 4 + 3)                                                 |
| `bun run compare:baseline -- --component checkbox`, twice                                                                                               | 0, 0 | 7 story pairs, 0 unaccepted; the two tables identical ("Look acceptance") |
| `GLAZE_BASELINE_RUN=field bun run compare:baseline -- --component checkbox --base baseline/checkbox-card-states --out .scratch/baseline/checkbox-field` | 0    | 4 story pairs, 0 unaccepted, 0 pixel differences                          |

Earlier rounds:

Review round (after merging `origin/next`; Chrome for Testing, macOS; final code). After a
second merge of `origin/next` (Pagination, Slider): regen (ledger 283), typecheck, lint (11
rebuilt), stylex-vars (199), skill:check all 0; dev checkbox + field specs, contracts,
pending-values and the three patterns 104 passed, 4 skipped; production the same plus
`pending-values.spec.ts` 110 passed; `test:ssr` 206 passed; `test:ssr:hydration` 25 passed;
diagnostics 17 stories, 0 findings. CI then failed `tests/system-themes.spec.ts` "grayRoles
follow the app palette" (a call site of mine: it read the old Ark DOM, `svg[data-checked]`'s
sibling, so `checked` was `null`); it now reads UI SDK's checked square (`[data-slot="checkbox"][aria-checked="true"]`;
`[data-checked]` is not in that ledger file's vocabulary): dev 3 passed, production 3 passed;
mutation (the row square's checked fill transparent) red. No other test reads the old checkbox DOM. Before it:

| Command                                                                                                                 | Exit | Counts                                             |
| ----------------------------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------- |
| `bun run migration:regen`                                                                                               | 0    | ledger 289 files                                   |
| `bun run typecheck`                                                                                                     | 0    | 5/5 programs                                       |
| `bun run lint`                                                                                                          | 0    | 9 rebuilt, DOM contract clean, dead code clean     |
| `bun run test:stylex-vars`                                                                                              | 0    | 199 passed, 0 failed                               |
| `bun run skill:check`                                                                                                   | 0    | 78 modules                                         |
| dev: checkbox spec + contract + pending-values, field spec + contract + pending-values                                  | 0    | 97 passed, 4 skipped (production-only leak checks) |
| dev: checkbox spec `--repeat-each=5`, twice (a single 10× run is killed by the sandbox at ~10 min)                      | 0, 0 | 145 + 145 passed, 10 + 10 skipped                  |
| `bun run storybook:build`                                                                                               | 0    | —                                                  |
| production: checkbox spec + contract + pending-values, `pending-values.spec.ts`, field spec + contract + pending-values | 0    | 103 passed                                         |
| production: checkbox spec `--repeat-each=10`                                                                            | 0    | 310 passed                                         |
| `bun run test:ssr`                                                                                                      | 0    | 204 passed                                         |
| `bun run test:ssr:hydration`                                                                                            | 0    | 22 passed                                          |
| `GLAZE_SWEEP_ONLY='^fluid-checkbox--' bun run test:diagnostics`                                                         | 0    | 17 stories, 0 findings                             |
| patterns: data-table, signup-form, availability-scheduler (dev / production)                                            | 0, 0 | 7 / 7 passed                                       |
| Field geometry script, 22 Field stories, reviewed head vs this branch (0.5px)                                           | 0    | 0 differences; full-page pixels 0 on all 22        |

First round:

Final pass on the final code (Chrome for Testing, macOS):

| Command                                                                                                                                                                                                    | Exit      | Counts                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run migration:regen`                                                                                                                                                                                  | 0         | ledger 294 → 292                                                                                                                            |
| `bun run typecheck`                                                                                                                                                                                        | 0         | 5/5 programs                                                                                                                                |
| `bun run lint`                                                                                                                                                                                             | 0         | no issues                                                                                                                                   |
| `bun run test:stylex-vars`                                                                                                                                                                                 | 0         | 199 passed                                                                                                                                  |
| `bun run skill:check`                                                                                                                                                                                      | 0         | 78 modules                                                                                                                                  |
| `bunx playwright test` checkbox spec, contract, pending-values (dev)                                                                                                                                       | 0         | 43 passed, 2 skipped (leak checks: production only)                                                                                         |
| `bun run storybook:build`                                                                                                                                                                                  | 0         | —                                                                                                                                           |
| `GLAZE_STORYBOOK_STATIC=true bunx playwright test` checkbox spec, contract, pending-values, `pending-values.spec.ts`                                                                                       | 0         | 47 passed                                                                                                                                   |
| `bun run test:ssr`                                                                                                                                                                                         | 0         | 204 passed                                                                                                                                  |
| `bun run test:ssr:hydration`                                                                                                                                                                               | 1, then 0 | 18 passed + 1 failed (Accordion chevron, flaky without this fixture too, Gaps 8); re-run 19 passed                                          |
| `GLAZE_SWEEP_ONLY='^fluid-checkbox--' bun run test:diagnostics`                                                                                                                                            | 0         | 15 stories, 0 findings                                                                                                                      |
| Call sites (dev): shape-sharp, foundations-form, fluid (semantics), data-table, availability-scheduler, field, signup-form, form-controls, root-provider-forms, fieldset, ask-user-questions, strict-reads | 1 → fixed | 174 passed, 2 skipped, 1 failed (field.spec cursor, Gaps 3); after the fix field spec + both contracts + checkbox on production: 100 passed |

## Gaps

1. **Pitfall (StyleX): two recipes on one element must not set the same property.** StyleX
   replaces a property whole, conditions included; a recipe composed onto another component's
   part sets disjoint properties, or the owner adds the conditions.
2. **Pitfall (StyleX): a `stylex.when.ancestor` condition sorts below a plain pseudo condition**
   on the same property (a lower `@layer`), so it cannot outrank it: `[data-disabled]` 0.5 beat
   `when.ancestor(':is([data-disabled])', fieldMarker)` 0.25. Write exclusive plain selectors
   (`choiceControlStyles.dim`).
3. **Pitfall (UI SDK presence and the animation clock):** UI SDK removes a leaving indicator on
   its own clock (about its duration plus a frame or two: 95ms for the 40ms erase, 262ms at 5×),
   not when its transitions finish, so a transition paused by `holdAnimations` can only be stepped
   inside that window. The erase test steps right after the press at 5× tempo. Worth a sentence in
   conventions §8.
4. **UI SDK's `FieldLabel` rendered as a non-label keeps `for`** (an attribute only `<label>`
   takes); a card title strips it in its `render`. A candidate upstream report (not drafted).
5. **The card's label holds UI SDK's hidden form input** (`data-slot="checkbox-input"`) beside the
   checkbox: a second labelable descendant, which HTML's label content model does not allow. It is
   UI SDK's own structure, also in its documented "label wrapping a checkbox"; not reported.
6. **UI SDK marks an invalid group with `aria-invalid` on its `role="group"`** (ARIA 1.2 does not
   list `group` for `aria-invalid`); the items carry none. Field's contract records it as the
   behaviour; worth a look with RadioGroup (`radiogroup` supports it).
7. **Ratio timing for the conventions §4 list:** tick erase `calc(fastExit * 2s / 3)` (FF 0.04s,
   ease-in); tick draw is `fastDuration` (FF 0.08s, ease-out).
8. Resolved this round: the two controllers (map `controller` as a list, #368: the seam and the module export `createCheckboxGroupController`), the gate self-test that named Checkbox (#368 reads the rebuilt list), and `upgrade.md` §3 (the `UPSTREAM-CHECKBOX-INDICATOR-START` row; the group checker draft joins the `checkpattern-*` row). Earlier: D1 (dispatcher), the Field contract hand-over (field.md "Contract for controls in a Field"), the Accordion hydration flake (#366 on `next`).
