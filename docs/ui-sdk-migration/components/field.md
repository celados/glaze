# Field on UI SDK

<!--
Component card (plan §7.1) and, once the work is done, the component's record (conventions §12).
`bun scripts/migration-card.mjs field` fills the derived parts; the dispatcher fills the rest
before dispatch; the implementer keeps it as the record and fills the sections marked
"Implementer". This is the only document a component PR writes.
-->

## Card (dispatcher)

| Field            | Value                                                                    |
| ---------------- | ------------------------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/field`                                                    |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/field.md`                    |
| Twin             | Switch (a simple control)                                                |
| Budget           | M (3 points, plan §7.3)                                                  |
| Styled file      | `src/components/field.tsx`                                               |
| Style files      | `src/styles/field-markers.stylex.ts`, `src/styles/field-parts.stylex.ts` |
| Motion files     | `src/motion/fluid/field.ts`                                              |
| Seam to add      | `src/primitives/field.ts`                                                |

**Oracle** (read for what they achieve, not their structure):

- Stories: `stories/fluid/field-parts-cases.tsx`, `stories/fluid/field-docs.tsx`, `stories/fluid/field.stories.tsx`, `stories/fluid/field-parts.stories.tsx`
- Tests: `tests/storybook/form-controls.spec.ts`, `tests/storybook/root-provider-forms.spec.ts`, `tests/storybook/fluid-hover-targets.spec.ts`, `tests/storybook/field-controlled.spec.ts`, `tests/storybook/field-parts.spec.ts`, `tests/foundations-form.spec.ts`, `tests/headless/e2e/tests/field.spec.ts`

**Old gate entries** (dropped automatically once `map/field.json` lists the export; read them
for the keys Glaze owned and why):

- `scripts/generate-machine-props-check.mjs:122: 'field#Field': {},`
- `scripts/generate-machine-props-check.mjs:123: 'field#FieldRoot': {},`

**Legacy ledger rows** this component's rebuild removes (each file is rebuilt, moved into your
own files, or no longer coupled; `bun run migration:regen` drops its line):

- `src/components/field.tsx`
- `src/components/internal/field-frame.tsx`
- `src/motion/fluid/field.ts`
- `src/styles/field.stylex.ts`
- `tests/storybook/field-parts.spec.ts`

**Legacy-layer files that stay** until Phase 5 (the headless layer, `src/headless/**`,
`tests/headless/**`): do not edit or remove them; their ledger lines stay.

- `tests/headless/e2e/app/demos/field.tsx`
- `tests/headless/e2e/tests/field.spec.ts`

**Call sites** to update (patterns, stories, examples):

- `patterns/blocks/signup-form/index.tsx`
- `stories/fluid/field-parts-cases.tsx`
- `stories/fluid/password-input.stories.tsx`
- `stories/fluid/field-docs.tsx`
- `stories/fluid/root-provider-forms-cases.tsx`
- `stories/fluid/select-cases.tsx`
- `stories/fluid/fieldset.stories.tsx`
- `stories/fluid/sidebar-docs-extra.tsx`
- `stories/fluid/editable.stories.tsx`
- `stories/fluid/dialog-settings.tsx`
- `stories/fluid/pagination.stories.tsx`
- `stories/fluid/form-controls-cases.tsx`
- `stories/previews/fluid-fixture-content.tsx`
- `stories/previews/fluid-fixture-forms.tsx`
- `stories/previews/foundations-form-preview.tsx`
- `examples/studio/src/view-dialogs.tsx`
- `examples/studio/src/task-sheet.tsx`
- `examples/studio/src/settings-pages.tsx`
- `examples/studio/src/task-dialogs.tsx`
- `examples/studio/src/team-dialogs.tsx`
- `examples/studio/src/project-dialogs.tsx`
- `examples/studio/src/member-dialogs.tsx`
- `examples/studio/src/confirm.tsx`
- `examples/studio/src/pages/projects.tsx`
- `examples/studio/src/pages/auth.tsx`
- `examples/studio/src/pages/states.tsx`
- `examples/studio/src/pages/toolbar.tsx`
- `examples/studio/src/pages/files.tsx`
- `examples/studio/src/pages/members.tsx`
- `examples/studio/src/pages/board.tsx`
- `examples/studio/src/mention-composer.tsx`

**Known traps** (from decisions.md and pitfalls.md; the dispatcher adds what applies):
Select naming (`UPSTREAM-LISTBOX-NAME`) and the accepted label-click-opens-the-list deviation;
content ownership of label, description and error (conventions §5); `oncePending` on a root with a
controlled input. Field is the dependency of every form control rebuilt after it: UI SDK's model
verbatim. Fieldset is a separate component.

**Layout-changing props** to answer (conventions §6): see "Layout-changing props" below.

## Decisions (implementer)

- **UI SDK's Field model, Glaze's field experience.** Exports: `Field`, `FieldLabel`,
  `FieldControl`, `FieldDescription`, `FieldError`, `FieldGroup` (UI SDK's parts and names),
  each typed `Omit<ComponentProps<typeof Sdk.Part>, own> & own`. `FieldSet` / `FieldLegend` stay
  in the seam only (Fieldset is a separate component). No controller, no `RootProvider`, no
  context hook: a custom control uses `useFieldControl()` from `@ui-sdk/solid/field`. The Ark
  mechanism is gone (machine, `FieldFrame`, JS message row, group controller); the Fluid
  Functionalism design the old `Field` drew is rebuilt as Glaze data props on these parts
  (review of PR #359: "drop mechanism, keep experience").
- **Glaze's data props** (styled-layer rule: data, no free-form slot, no `children` added):
  - `Field`: `size`, `orientation` (`vertical` | `horizontal` | `responsive`), `reserveMessage`
    (`boolean | number`: caption lines kept for the first error; `true` = 1), `success`
    (`boolean`; `false` is the same as absent), `styles`.
  - `FieldLabel`: `action` (a `FieldAction`), `visuallyHidden`, `styles`.
  - `FieldControl`: the `ControlDecoration` keys (`icon`, `trailingIcon`, `suffix` (text),
    `action` (a `FieldAction`)) and `styles`.
  - `ControlDecoration = { icon?, trailingIcon?, suffix?, action? }` (exported type): the one
    decoration contract every control rebuilt into a field shares (see "Contract for controls in a
    Field").
  - `FieldAction = { label, icon?, onClick?, pressed?, disabled?, render? }`: a button Glaze
    draws; `render` swaps the host (a link), as on every part. This replaces the old `trailing`
    and `labelAction` JSX slots. Disabled when its own `disabled` is set, when its control is
    disabled or read-only (`FieldControl action`), or when the field is disabled (both): a
    `<button>` is natively `disabled`; a `render` host gets `aria-disabled="true"` and
    `tabindex="-1"`, and its click, auxclick, Enter and Space are cancelled (a link does not
    navigate).
  - `FieldDescription`, `FieldError`, `FieldGroup`: `styles` (`FieldGroup` also `size`).
- **Content ownership (conventions §5).** `FieldLabel`, `FieldDescription` and `FieldError` keep
  UI SDK's `children` (the text; `FieldError` without children shows the browser's message). The
  field's parts are the app's composition on UI SDK's parts; Glaze designs the rows through the
  data props above.
- **State on the root, read by the parts.** `Field` writes `data-orientation` and `data-success`
  (Glaze attributes, DOM contract) beside UI SDK's `data-invalid` / `data-disabled`, and
  `--field-reserve-lines` while `reserveMessage` is on; the public `FieldFrameContext`
  (`src/primitives/control-frame.tsx`) carries `success` (the frame draws the tick) and
  the reserved lines (the error then only fades) to the parts and to the controls inside.
- **Orientation is a prop, not a Switch special case.** The former `:has(> [data-slot="switch"])`
  row is removed. A row is a grid: the control in its own column, the label, description and
  errors stacked in the other (FF's `FieldContent` text column, without a wrapper); the control
  sits at the start when it precedes its label, at the end when it follows it
  (`:has(> [data-slot="field-label"]:first-child)`); beside one line it centers, beside a message
  it aligns to the label's line; the label takes the control's text color (FF's `FieldTitle`
  look). `responsive` turns into the row in a `FieldGroup` 28rem wide (the group is the
  `field-group` size container again). Old default: vertical, also for a Switch, so every Switch
  call site passes `orientation="horizontal"`.
- **One control frame**, a public Glaze primitive since 2026-11-14
  (`src/primitives/control-frame.tsx`, look in `src/stylex/control-frame.ts` over
  `src/styles/control-frame.stylex.ts`). It draws the box (FF's real 1px `border` since
  2026-12-08, the owner's call: an inset-shadow hairline over `borderWidth: 0` put the text 1px
  off FF's Input, Textarea and Select trigger), focus border, hover fill, invalid tint, disabled look, the field's `success` tick and the decorations,
  from the state of the one child marked `data-frame-control` (`:has(> [data-frame-control]
  :focus-visible / :disabled / [data-disabled] / [aria-invalid="true"] / [aria-expanded="true"])`),
  so it names no component's slot. `FieldControl` always renders the frame's `<span>`: while there
  is nothing to draw (no decoration, `success` not `true`) it is `display: contents` and the
  control draws its own box (`self`); with something to draw it is the box and the control is
  bare. The same elements serve both, so a field turning `success` while its control has focus
  keeps the focus (the reason the first pass drew the box for `success={false}`). A textarea in the
  box keeps its 3–10 line contract; the box follows its height and the glyphs, tick, suffix and
  action sit on its first line. A press on the box outside the control and the action focuses the
  control. The Select trigger in a field is the first composite in it (`flush`: the trigger fills
  the box and takes every press; the tick sits before its chevron).
- **Look and motion in CSS** (`src/styles/field-parts.stylex.ts` for the parts,
  `src/styles/control-frame.stylex.ts` for the box). The error opens with
  `@starting-style` (height 0 → auto, opacity 0 → 1) on the `moderate` spring tokens; in a
  reserved room it only fades. `reserveMessage` pads the field by 4px + N caption lines while no
  error shows; the first error is at least N lines tall (`min-height`), so the field is as tall as
  the larger of the room and its errors: an error of up to N lines moves nothing, a taller one (or
  several) grows the field by the difference. The tick draws with `@starting-style` (`stroke-dashoffset` 1 → 0)
  over `motion.fastDuration` (FF input-copy's 0.08s, ease-out: a token, no ratio needed).
  Colour fades keep `motion.colorFade` (FF's 80ms).
- **Style files.** `src/styles/field-parts.stylex.ts` holds only the rebuilt parts (owned through
  the DOM contract's `files`). The Ark-era recipes (`fieldStyles`) were deleted on 2026-12-08 with
  their last importer: `input()` now composes the control frame's `self` box. `fieldMarker` moved
  to the new file (the new Field sets it).
- **`oncePending` on `Field`**, naming `invalid` (unchanged; see Mutations for why it stays).

### Legacy field frame (deleted 2026-12-08)

`src/styles/field.stylex.ts` is gone: its last importer, `src/stylex/input.ts` (`input()`), now
composes `controlFrameStyles.self`, the box a `FieldControl` without decorations wears.

## Contract for controls in a Field

The rule every control rebuilt after Field follows (NumberInput, Combobox, DateInput /
DatePicker, PasswordInput, TagsInput, PinInput, Checkbox, RadioGroup, and the rest). Field's public
API is frozen: a control joins it; it does not change it.

**Joining UI SDK's Field (naming, description, error, state).** Use UI SDK's control inside UI
SDK's `Field` (Glaze's `Field` is UI SDK's root). UI SDK's controls join it themselves; a Glaze
part that is not UI SDK's control calls `useFieldControl()` from `src/primitives/field.ts` and spreads
`field.props(...)` on its focusable element (docs: field.md "Custom Controls"). Then the field's
`FieldLabel` names it (`for` / `aria-labelledby`), `FieldDescription` and the shown `FieldError`s
describe it (`aria-describedby`), `invalid` reaches it as `aria-invalid` (and UI SDK's
`data-invalid` on every part), `disabled` (the field's, or a `<fieldset>`'s) disables it, and its
own `required` marks the label with Glaze's asterisk. Read the field's state from UI SDK
(`useFieldControl()?.disabled()`, the parts' render state), never from Glaze.

**Getting the frame and the decorations.** A control with a box draws it through the public
control frame, behavior in `@celados/glaze/primitives/control-frame`
(`src/primitives/control-frame.tsx`) and look in `@celados/glaze/stylex/control-frame`
(`controlFrameStyle(options)`, the contract in its header), not with styles of its own. An app's
own control joins the same way (Field's "Composed from the layers" story):

- Render `<ControlFrame {...cf.frame()}>` around the element(s) of the box and set
  `data-frame-control` on the **one direct child** whose state the box shows (the focusable
  element: the input, the trigger button, the segment group). The frame reads `:focus-visible`,
  `:disabled` / `data-disabled`, `data-invalid` / `aria-invalid="true"` and
  `aria-expanded="true"` from it, and a press on the box outside it focuses it. That child styles
  itself bare (`cf.control()` for a native input; a composite's own look drops its border, ring,
  fill and opacity, as `selectStyle({ framed: true }).trigger` does).
- `controlFrameStyle({ drawn: false })`: the frame is `display: contents` and `cf.control()` is
  a native control that draws its own box (a `FieldControl` with nothing to decorate).
- Decorations: the styled controls take `ControlDecoration` data (`icon`, `trailingIcon`,
  `suffix`, `action`; JSDoc on the type in `src/components/field.tsx`) where they make sense; the
  glyphs, suffix and tick are elements styled by `cf.icon()`, `cf.trailingIcon()`,
  `cf.suffix()`, `cf.tick()`. An action is a `FrameAction` (UI SDK's button). Its own behaviour
  parts (NumberInput's steppers, Combobox's clear and chevron, a date input's calendar button)
  are its own parts inside the frame, after the control element.
- `controlFrameStyle({ flush: true })` when the control's own element fills the box and must
  take every press (a trigger button); place `<FrameTick />` beside the trailing glyph.
- `<ControlFrame locked>` when the control cannot change its value (disabled, read-only): every
  `FrameAction` inside is disabled.
- Outside a Glaze `Field` (`useFieldFrame()` is `null`) a control may keep its standalone look;
  inside one it must use the frame.

**What a control must not do.**

- Wrap itself (or be wrapped by the app) in a second `FieldControl`: `FieldControl` is the
  native-input control, not a container. There is no public `FieldFrame` with `children`.
- Keep a success state of its own: success is the field's (`Field success`).
- Render an error row, error text or description of its own inside a field: errors are
  `FieldError`s, descriptions `FieldDescription` (a standalone `error` prop, like
  `SelectTrigger error`, stays for use outside a field only).
- Select on another component's `data-slot` from the frame, or add a state attribute for the
  frame to read: the frame reads only `data-frame-control` and the states above.

**What `success` on `Field` means for a composite.** Decoration only: while `success` is `true`
and the field does not show as invalid (no `data-invalid` on the field), the frame shows the tick
in the success color, drawn over `motion.fastDuration`. A text control shows it at the trailing
edge (it replaces `trailingIcon`); a composite with a trailing affordance shows it immediately
before that affordance (the Select chevron; NumberInput's steppers; a date input's calendar
button). `false` is the same as absent. It never changes the value, validity or ARIA.

**Orientation and messages.** `orientation`, `reserveMessage` and the message rows are the
field's layout: a control is one grid item (its frame, or its root element) and needs nothing
to take part.

**Choice controls (checkbox, radio, switch).** A choice control is its own box: it does not
use the text `ControlFrame` (no `data-frame-control`, no decorations, no `FieldControl`), and
it ignores `Field success` (the tick is a text control's decoration; nothing changes on a
choice control). The old build showed no success state on one either: `success` was a prop of
the text `Field` only (its frame's tick), and the compound `FieldRoot` that held a checkbox or
a switch had none. In a horizontal `Field` the control is one grid cell beside the label; a
bare control reads the field's hover itself (`:is([data-slot="field"]:hover *)`).

**Disabled dimming: each visual element once.** The field never dims its root. Field's text
parts dim themselves (`FieldLabel`, `FieldDescription`: 0.5 while `data-disabled`). A choice
control dims its own box (its mark inherits it) by composing `choiceControlStyles.dim`
(`src/styles/choice-card.stylex.ts`) on it: 0.5 on its own, 0.25 inside a disabled field (the
old build's Field 0.5 × control 0.5, written as one value, so no element is dimmed by two
nested opacities), `pointer-events: none`. A choice card's frame is not dimmed. A labeled row
(`Checkbox label`, a group row) dims as one element (0.5), as before.

**The choice card: valid anatomy.** A `FieldLabel` around a whole horizontal `Field` is a
card (UI SDK's "label wrapping a field"); Field composes the card's frame on every `FieldLabel`
(`choiceCardStyles.card`, `src/styles/choice-card.stylex.ts`), keyed on
`:has(> [data-slot="field"])` and reading only Field's attributes and the control's
`aria-checked` / `:focus-visible`, so a radio or a switch card needs nothing new. HTML allows
no label inside a label and only phrasing content in one, so:

- the card is the **only** `<label>`;
- the **title** is the field's own `FieldLabel`, rendered as a non-label element through
  `render` and without `for` (`render={(props) => <span {...omit(props, 'for')} />}`): UI SDK
  still names the control with it (`aria-labelledby`), so the control's name is the title
  alone;
- the **description** (`FieldDescription`) or **error** (`FieldError`) under it describes the
  control (`aria-describedby`), rendered as a `<span>`; the `Field` itself renders as a `<span>`.

Looks: rest (1px border, `size.px` padding, container radius), hover (hover fill; the label's
hover reaches its control, which lights itself), focus (a 1px focus ring while the control has
keyboard focus; the control drops its own ring in a card), checked (the border at the
foreground's 40%; mixed keeps the rest border, as on the old build), invalid (the frame is
unchanged and the **title stays in the text colour**: Field's label recipe exempts a card's
title from the invalid colour; the control and the error show it), disabled (the frame is
unchanged; contents dim as above). A press anywhere on the card (frame, title, description)
toggles the control once; Enter in a card toggles like Space (the control's own handler).

**A group's label and its items' labels.** A group (`CheckboxGroup`, a radio group) is named
once, by one of: the field's `FieldLabel` (UI SDK sets the group's `aria-labelledby`), the
app's `aria-label` / `aria-labelledby`, or a `<fieldset>`'s `<legend>` through
`aria-labelledby` (a legend names the fieldset, not the group inside it). Each item is named
by its own row label alone; the group's name is never part of an item's name (assistive
technology announces the group as focus enters it). The field's description and shown errors
describe the group, and `invalid` marks the group (`aria-invalid` on it), not its items.

**Acceptance matrix for groups.** Every choice group passes, with tests, on the group and on
an item:

| Case                           | On the group                                                                                     | On an item                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `disabled`                     | every item disabled (out of the tab order, faded, not submitted)                                 | that item only; a checked disabled item stays checked and submits nothing                      |
| `readOnly`                     | every item focusable, `aria-readonly`, unchanged by press and Space                              | that item only; it submits its value                                                           |
| `invalid`                      | the group's `Field invalid`: `aria-invalid` and the error describe the group                     | not an item state: validity is the group's (a lone control is invalid through its own `Field`) |
| `required`                     | the submit is blocked until one item is checked; the error shows                                 | not an item state in a group (a lone control's `required` blocks until checked)                |
| form submission                | each checked enabled item submits `name=value` under the group's `name`; unchecked items nothing | —                                                                                              |
| reset                          | every item returns to the group's `defaultValue`                                                 | —                                                                                              |
| inside a disabled `<fieldset>` | every item disabled and not submitted, before and after hydration                                | —                                                                                              |

Checkbox passes it in `tests/storybook/checkbox.spec.ts` ("the group matrix", story
`fluid-checkbox--group-form`; the lone control's cases: "form: …", "a disabled <fieldset> …",
"in a Field …", contract "a read-only checkbox …").

**Hand-overs waiting for this contract.**

- NumberInput: the number steppers of the old `FieldInput type="number"` as its own parts inside
  the frame, after the input (minus/plus glyph buttons, outside the tab order, `step="any"` steps
  by 1 within min/max, disabled with the field; old tests "steppers step the value…",
  "step=\"any\" steps by 1 within min", "a disabled field disables its buttons"); the tick before
  them.
- The file control: the file glyph of `FieldInput type="file"` as `icon` (muted text until a file
  is picked; old test "a file input has a file icon and muted text until a file is picked").
- Checkbox: done (the choice cards, Deferred 3: `choiceCardStyles.card`, Field-owned; see
  "The choice card" above). RadioGroup and Switch reuse the card and `choiceControlStyles.dim`.

## Layout-changing props

| Prop                                                                        | Answer                                                                                                                         | Test                                                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `Field orientation`                                                         | `horizontal`: grid row, control column by DOM order, text column; `responsive`: the same at a 28rem `FieldGroup`               | spec "orientation: …", "a horizontal field puts a Switch …"                                        |
| `Field reserveMessage` (`true` / a number of lines)                         | 4px + N caption lines under the last part while no error shows; the first error is ≥ N lines and only fades                    | spec "reserveMessage: …" (both); signup-form "a field error takes its reserved line"               |
| `FieldControl icon` / `trailingIcon` / `suffix` / `action`, `Field success` | the frame becomes the box: 12px inset, 8px gaps, glyphs 16px, action 24px inset 8px from the edge; a textarea keeps 3–10 lines | spec "icon: …", "trailingIcon: …", "a suffix …", "an action …", "success: …", "a textarea keeps …" |
| `FieldLabel action`                                                         | a flex row: label at the start, action at the end, one baseline, above the box                                                 | spec "a label action …"                                                                            |
| `FieldLabel visuallyHidden`                                                 | the label leaves the layout (1px clip); an action still shows at the row's end                                                 | spec "trailingIcon: …", "a label action …"                                                         |
| `FieldControl render` (`<textarea>`, `<select>`)                            | `:is(textarea)` grows 3 → 10 lines then scrolls, also in a drawn frame; `:is(select)` keeps the box, pointer cursor            | spec "a textarea grows …", "a textarea keeps …"                                                    |
| A Select (any composite) in a `Field`                                       | the control frame is its box (`flush`), the tick before its chevron                                                            | spec "a Select in a field" (4 tests)                                                               |
| `Field size`, `FieldGroup size`                                             | a size theme on the root                                                                                                       | (theme mechanism shared with every component)                                                      |

## Requirements (implementer)

Experience = design, layout, feedback, motion a user sees; mechanism = how Ark/Zag delivered it.

| #   | Requirement (from the old component)                                                 | Experience or mechanism      | How it is met on UI SDK (or dropped / deferred)                                                                                                                                                                                  | Test                                                                                                               |
| --- | ------------------------------------------------------------------------------------ | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| R1  | Label names the control; description and error describe it                           | experience (a11y)            | UI SDK (`for`, `aria-labelledby`, `aria-describedby`)                                                                                                                                                                            | contract: labelling; hydration                                                                                     |
| R2  | Label click focuses a text control                                                   | experience                   | native `<label for>`                                                                                                                                                                                                             | contract "clicking the label …"                                                                                    |
| R3  | Hairline box at rest, control height                                                 | experience                   | `control`, `box`                                                                                                                                                                                                                 | spec "at rest", "a decorated box …"                                                                                |
| R4  | Hover fills; focus ring neutral, wins over the invalid tint                          | experience                   | control pseudo-classes; the box reads them through `:has()`                                                                                                                                                                      | spec "hover fills …", "a decorated box …"                                                                          |
| R5  | Disabled dims, no hover fill                                                         | experience                   | `:disabled`, `[data-disabled]`, `:has(> :disabled)` on the box                                                                                                                                                                   | spec "disabled: …", "a decorated box …"; contract                                                                  |
| R6  | Invalid label and error in the danger color                                          | experience                   | `[data-invalid]`                                                                                                                                                                                                                 | spec "hover fills …"                                                                                               |
| R7  | Error appears with the `moderate` spring (height + fade)                             | experience (motion)          | `@starting-style`, `interpolate-size`, spring tokens                                                                                                                                                                             | spec "an error opens …"                                                                                            |
| R8  | Reduced motion keeps the fade                                                        | experience                   | `@starting-style` height `auto` under reduced motion                                                                                                                                                                             | spec "reduced motion: …"                                                                                           |
| R9  | Error led by a circle-alert glyph                                                    | experience                   | `::before` mask                                                                                                                                                                                                                  | spec "an error opens …", "several errors …"                                                                        |
| R10 | Required mark                                                                        | experience                   | automatic asterisk from `required` (was opt-in `FieldRequiredIndicator`)                                                                                                                                                         | spec "a required control …"                                                                                        |
| R11 | Leading icon that wakes on hover / focus                                             | experience                   | `icon` on FieldControl, in the box                                                                                                                                                                                               | spec "icon: …", "right to left: …"                                                                                 |
| R12 | Textarea 3 → 10 lines; native select                                                 | experience                   | `render` + `:is(textarea)` / `:is(select)`, in `self` and in the drawn frame (`bare`)                                                                                                                                            | spec "a textarea grows …", "a textarea keeps …" (geometry)                                                         |
| R13 | No dead row under a field without message                                            | experience (layout)          | the error is unmounted while hidden                                                                                                                                                                                              | spec "a field with no message …"                                                                                   |
| R14 | Controlled value keeps every keystroke                                               | experience                   | native input                                                                                                                                                                                                                     | spec "a controlled value …"                                                                                        |
| R15 | `invalid` from the app                                                               | experience                   | `Field invalid`, `FieldError match={!!error}`                                                                                                                                                                                    | contract; pending-values                                                                                           |
| R16 | Native validation                                                                    | experience (new)             | UI SDK                                                                                                                                                                                                                           | contract (3); spec "browser's message"                                                                             |
| R17 | Forms: name, disabled fieldset, reset                                                | experience                   | native                                                                                                                                                                                                                           | spec "forms: …"; contract; hydration                                                                               |
| R18 | Switch and Select in a field                                                         | experience                   | UI SDK's controls join UI SDK's Field                                                                                                                                                                                            | contract (4) + `checkPattern('switch')`; select.spec                                                               |
| R19 | Native attributes, handlers, `render`, `class`/`style`                               | experience (API)             | props spread verbatim, `withStyleX`                                                                                                                                                                                              | spec "native attributes …"                                                                                         |
| R20 | Forced colors: the box keeps an edge                                                 | experience (accepted change) | the real 1px border keeps the edge in the system color, 2px `Highlight` outline on focus, under `forced-colors` (control and frame). `origin/next` drew no edge: its frame was a box-shadow ring only, which forced colors drops | spec "forced colors"                                                                                               |
| R21 | No leaks after unmount                                                               | experience                   | UI SDK owns the parts                                                                                                                                                                                                            | spec leak check + positive control (production)                                                                    |
| R22 | Server HTML names and describes; submits before hydration                            | experience                   | UI SDK server render                                                                                                                                                                                                             | hydration spec; ssr test                                                                                           |
| R23 | Group: 12px stack                                                                    | experience                   | `FieldGroup`                                                                                                                                                                                                                     | geometry (multiple-fields, fieldset stories)                                                                       |
| R24 | `reserveMessage`: neighbours never move when an error appears                        | experience (layout)          | Field `reserveMessage` (`true` = 1 line, or N lines): reserved padding, the first error ≥ N lines, only fades; a taller error grows the field (JSDoc). `origin/next` reserved one line only                                      | spec "reserveMessage: …" ×2 (every frame, 0px, enter and leave, both sizes); signup-form                           |
| R25 | Success tick, drawn, hidden while invalid, replaces `trailingIcon`                   | experience (feedback)        | Field `success` → `data-success`; the frame's tick (mounted while `success` is `true`); CSS on `[data-success]:not([data-invalid])`; beside a Select's chevron                                                                   | spec "success: …" ×2 (timing), "success yields …", "the field's success tick sits beside the chevron"; signup-form |
| R26 | `trailingIcon`                                                                       | experience                   | FieldControl `trailingIcon`, same wake as `icon`                                                                                                                                                                                 | spec "trailingIcon: …"                                                                                             |
| R27 | Trailing content: a text suffix, an action (reveal toggle)                           | experience                   | FieldControl `suffix`, `action` (data); focus on the action leaves the box unringed; disabled with a disabled or read-only control                                                                                               | spec "a suffix …", "an action …", "a disabled field or read-only control …"                                        |
| R28 | `labelAction` beside the label, outside its name, before the box                     | experience                   | FieldLabel `action` (data, `render` for links); disabled with the field (a link: `aria-disabled`, out of the tab order, no navigation)                                                                                           | spec "a label action …", "a disabled field or read-only control …"                                                 |
| R29 | Hidden label that still names (`labelHidden`)                                        | experience (a11y)            | FieldLabel `visuallyHidden` (or `aria-label` on the control)                                                                                                                                                                     | spec "trailingIcon: …", "a label action …"                                                                         |
| R30 | `orientation` horizontal / responsive; `FieldContent` text column; `FieldTitle` look | experience (layout)          | Field `orientation`; grid text column; row label in the text color                                                                                                                                                               | spec "orientation: …", "a horizontal field puts a Switch …"                                                        |
| R31 | Nested field set: title legend vs label legend                                       | experience                   | legacy Fieldset around new Fields (Switch rows)                                                                                                                                                                                  | spec "a nested field set …"                                                                                        |
| R32 | Several errors, duplicates collapsed                                                 | experience                   | one `FieldError` per message; the app dedupes                                                                                                                                                                                    | spec "several errors …"                                                                                            |
| R33 | Description and error together (old: error replaced the description)                 | experience (accepted change) | UI SDK shows both, both describe the control (map: accepted behaviour change)                                                                                                                                                    | spec "a description stays …"                                                                                       |
| R34 | `FieldSeparator` (plain rule, "or" rule)                                             | experience                   | **Gap**: needs a styled Separator, which does not exist yet (Gaps 4)                                                                                                                                                             | — (scenario kept in this record)                                                                                   |
| R35 | Shared group hover (the nearest field lights across the gaps)                        | experience                   | **Deferred** to the shared list-highlight module (Deferred 1)                                                                                                                                                                    | —                                                                                                                  |
| R36 | Error exit motion (collapse on hide)                                                 | experience                   | **Deferred** to UI SDK (`upstream/field-error-exit.issue.md`); no local presence state                                                                                                                                           | —                                                                                                                  |
| R37 | Choice cards (Checkbox in a card)                                                    | experience                   | **Parked** until Checkbox is rebuilt (Deferred 3)                                                                                                                                                                                | —                                                                                                                  |
| R38 | One box for every control in a field (Select trigger, the next composites)           | experience                   | the internal control frame; Select's trigger `flush` in it: hairline, hover, focus, field invalid tint, disabled (field and select), tick, reserve, orientation                                                                  | spec "a Select in a field" (4 tests)                                                                               |
| M1  | Number steppers on `FieldInput type="number"`                                        | experience, moved            | handed to NumberInput (Gaps 5)                                                                                                                                                                                                   | —                                                                                                                  |
| M2  | File glyph on `FieldInput type="file"`                                               | experience, moved            | handed to the file control (Gaps 5)                                                                                                                                                                                              | —                                                                                                                  |
| M3  | `FieldRootProvider` / `useField` machine, `ids`, `index`                             | mechanism                    | dropped: UI SDK's Field has no controller; `id` per part                                                                                                                                                                         | —                                                                                                                  |
| M4  | `FieldErrorText errors` array                                                        | mechanism                    | dropped: one `FieldError` per message (R32 keeps the experience)                                                                                                                                                                 | —                                                                                                                  |

## Deferred requirements (implementer)

1. **Shared group hover** (R35). Old behaviour (`origin/next`: `src/motion/fluid/field.ts`
   `attachFieldGroup` on `createFluidHover`, `src/components/internal/field-frame.tsx`):
   - Targets: each field root in a `FieldGroup`, registered by `data-fluid-hover-index` (the
     `index` prop); the group is the pointer surface (`position: relative`), axis `y`.
   - Pick: the field under the pointer; in a gap, the field whose centre is nearest along `y`;
     a pointer on a disabled field (`data-disabled` on its root) lights nothing (no fallback to a
     neighbour); leaving the group lights nothing; a click in a gap does nothing (`gapClick:
     false`). The group reports `data-fluid-hover-active-index` while one is lit.
   - Paint: no highlight element (`hidden: () => true`): the lit field's box takes the hover fill
     and its glyphs wake (stroke 1.5 → 2, muted → foreground); a focused field keeps its ring and
     takes no fill. Fade: the box's 80ms colour transition (`colorFade`, Tailwind ease); the pick
     itself is instant on `pointermove`.
   - Tests that covered it: `verification/fluid/semantics-content.ts` "Fluid InputGroup: the
     hover scope follows the pointer and leaves with it" (index 1 over Email, cleared on leave,
     no highlight element, controller released on unmount); `verification/fluid/semantics-forms.ts`
     "Field: a group lights the nearest field and releases on unmount";
     `tests/storybook/fluid-hover-targets.spec.ts` "a disabled field in an input group paints no
     field" (story `fluid-field--group-error`).
   - Rebuild: with the shared list-highlight module scheduled with the Menu phase (the same
     module Select's and Accordion's travelling highlight wait for), as a `FieldGroup` option
     whose items are the fields; until then each control lights on its own `:hover`. This is not
     covered by decisions.md "CSS approximations".
2. **Error exit motion** (R36). UI SDK 0.1.0-beta.1 removes a hidden `FieldError` in the same task
   (measured 2.4 ms after the change, before the first frame), never sets `data-ending-style`, and
   `FieldError` has no `keepMounted`. Draft: [upstream/field-error-exit.issue.md](../upstream/field-error-exit.issue.md)
   (not filed). Once UI SDK gives the error an exit, Glaze adds `[data-ending-style]` height/opacity
   to `fieldPartStyles.error` (the old collapse: the `moderate` exit tween, 0.12s ease-out).
3. **Choice cards** (R37). The three cases of the old `field-parts.spec.ts` ("render as a
   bordered block that rings on keyboard focus and toggles on Enter", "hovering anywhere lights
   the box; a disabled or invalid one stays put", "a card with a checked box keeps a strong
   border") stay parked for the Checkbox rebuild, which un-parks them using these Field
   capabilities: a `FieldLabel` wrapping a whole `Field` (UI SDK's "label wrapping a field"
   model), `Field orientation="horizontal"` with the Checkbox before its text (control column at
   the start), the text column (title = the row's `FieldLabel`, which takes FF's `FieldTitle`
   look, plus `FieldDescription` / `FieldError`), and `Field disabled` / `invalid`. What the
   Checkbox task adds: the card frame on a `FieldLabel` that wraps a field (border, `size.px`
   padding, container radius, hover fill, focus-visible ring, strong border while checked; the
   old `fieldCardStyles.card`) and the Checkbox reading the field marker's hover.

## What was built (implementer)

- Seam `src/primitives/field.ts`; styled `src/components/field.tsx`; styles
  `src/styles/field-parts.stylex.ts` (`fieldPartStyles`, `fieldMarker`, `controlMarker`); legacy
  `src/styles/field.stylex.ts` (`fieldStyles`, `cardMarker`, `LEGACY`).
- Stories `stories/fluid/field.stories.tsx`, `field-cases.tsx`, `field-docs.tsx`: Playground, Basic,
  Multiple Fields, Error State, Parts, Validation, ServerError, Controls, WithControls,
  InFieldset, Rtl, NativeProps, and restored: Decorations (icons, tick, reveal action, hidden
  label with trailing glyph, tick yielding to an error, suffix, disabled), LabelAction, Messages
  (description + error, reserved line), MultipleErrors, Orientation, NestedFieldset.
- Tests `tests/storybook/field.spec.ts` (restored cases rewritten against the new shape),
  `tests/storybook/signup-form.spec.ts` (reserved line, tick), contract, hydration, ssr,
  pending-values (unchanged).
- Call sites: signup pattern (`reserveMessage` + `success` on Name and Email), studio settings
  page (`suffix=".northwind.app"` back on the control), Switch fields pass `orientation`.
- `scripts/verify-consumers.mjs`: the consumer fixture uses `Field`, `FieldLabel`, `FieldControl
  required`, `FieldDescription`.
- `scripts/discovery-groups.json` purpose and the catalog; upstream drafts.

## Mutations (implementer)

Dev server; each break restored after its run. All red.

| Claim                                        | Mutation                                       | Test                                                   | Result   |
| -------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------ | -------- |
| reserveMessage keeps the line                | drop `s.reserveMessage` on Field               | spec "reserveMessage"; signup "reserved line"          | red, red |
| reserved error only fades                    | drop `s.errorReserved`                         | spec "reserveMessage"                                  | red      |
| success tick shows                           | tick `display` stays `none`                    | spec "success: a tick"; signup "success tick"          | red, red |
| tick draws                                   | `@starting-style` → `@media print` on the path | spec "success: a tick"                                 | red      |
| tick draw timing (`fastDuration`)            | `moderateDuration`                             | spec "success: a tick"                                 | red      |
| tick yields to an error                      | `succeeded` without `:not([data-invalid])`     | spec "success yields"                                  | red      |
| trailing glyph gives way to the tick         | trailing glyph never hides                     | spec "success yields"                                  | red      |
| trailing glyph wakes on focus                | trailing glyph without the wake styles         | spec "trailingIcon"                                    | red      |
| visually hidden label                        | drop `s.labelHidden`                           | spec "trailingIcon"                                    | red      |
| decorated box focus ring                     | box focus → hairline                           | spec "a decorated box"                                 | red      |
| decorated box hover fill                     | box hover selector → `:focus`                  | spec "a decorated box"                                 | red      |
| press on the box padding focuses the control | drop `control.focus()`                         | spec "a decorated box"                                 | red      |
| action keeps its element (and focus)         | re-key the action on its label                 | spec "an action inside the box"                        | red      |
| suffix                                       | render an empty span                           | spec "a suffix"                                        | red      |
| label action on one row                      | label row → column                             | spec "a label action"                                  | red      |
| label action outside the label / name        | drop the label from the row                    | spec "a label action"                                  | red      |
| horizontal is a row                          | `[horizontal]: 'flex'`                         | spec "orientation"; "a horizontal field puts a Switch" | red, red |
| a control after its label sits at the end    | wide label-first columns swapped               | spec "orientation"                                     | red      |
| responsive reads its group's width           | `containerType: 'normal'` on FieldGroup        | spec "orientation"                                     | red      |
| row label in the text color                  | row label muted                                | spec "orientation"                                     | red      |

Second review (dev server; each break restored after its run; all red):

| Claim                                           | Mutation                                                  | Test (`field.spec.ts`)                      | Result                                      |
| ----------------------------------------------- | --------------------------------------------------------- | ------------------------------------------- | ------------------------------------------- |
| an action is disabled with its control or field | `off = () => !!props.action.disabled` (control-frame.tsx) | "a disabled field or read-only control …"   | red                                         |
| a disabled custom host cancels activation       | drop `if (off()) return cancel(event)` in `onClick`       | same                                        | red                                         |
| a disabled custom host leaves the tab order     | `tabindex` getter returns `undefined`                     | same                                        | red                                         |
| read-only locks the box action                  | drop the `readonly` term of `locked()` (field.tsx)        | same                                        | red                                         |
| `success={false}` draws nothing                 | `drawn = decorates(props) \|\| design !== null`           | "a textarea keeps its three-to-ten-line …"  | red                                         |
| a textarea's box follows its height             | box `height` under `:has(> textarea…)` → `size.control`   | same                                        | red                                         |
| glyphs sit on a textarea's first line           | icon `marginBlockStart` → 0                               | same                                        | red                                         |
| `reserveMessage` reserves N lines               | padding `calc(${captionLine} + 4px)` (one line)           | "reserveMessage: the reserved lines hold …" | red                                         |
| a shorter error keeps the room                  | first error `minHeight` → `null`                          | same                                        | red                                         |
| error timing (completion, not only shape)       | every animation's `playbackRate = 2` (init script)        | "an error opens …", "the tick draws over …" | red, red (414ms < 750; 209ms < 350)         |
| same                                            | `playbackRate = 0.1`                                      | same                                        | red, red (explicit 4000ms sampling failure) |
| the frame reads the Select trigger              | drop `data-frame-control` on the trigger                  | "a Select in a field"                       | 2 of 4 red                                  |
| the tick sits beside the chevron                | drop `<FrameTick />` in SelectTrigger                     | same                                        | 1 of 4 red                                  |
| the select box dims once                        | drop `opacity: 1` from `selectStyles.framed`              | same                                        | 1 of 4 red                                  |
| a Select in a field takes the frame             | `framed = () => false`                                    | same                                        | 3 of 4 red                                  |

Earlier rows (R4–R12, R19, R20) were run by the first pass of this PR and are unchanged by this
fix. `oncePending` on `invalid` stays green when removed (a UI SDK scope between Glaze's root and
the app absorbs the pending read, conventions §2); the helper stays by the rule. R1, R2, R16–R18,
R22, R32, R33 are UI SDK's behaviour (or the app's dedupe), asserted, not Glaze lines to break.

## Gaps

1. **A rebuilt component cannot move its legacy recipes into a new file on the ledger.** The
   review asked for `fieldStyles` in its own file on the ledger and `field.stylex.ts` purely new;
   `lint-legacy-ledger` refuses any line new since the base ("the ledger may only shrink") unless
   git sees a rename, and a split leaves the old path in place, so it is never a rename. The PR
   therefore keeps the legacy recipes at the listed path `src/styles/field.stylex.ts`
   (`LEGACY`-marked exports, on the ledger, importers unchanged) and puts the rebuilt parts in
   `src/styles/field-parts.stylex.ts` (the DOM contract's `files`). Proposed: let the ledger accept
   a new file whose exports are all `LEGACY`-marked when the listed file it was split from loses
   them, so the conventional path can hold the new parts.
2. **Upstream defect (drafted):** Field's server `aria-describedby` names absent ids and a shown
   `FieldError` renders another id ([upstream/field-server-error-id.issue.md](../upstream/field-server-error-id.issue.md),
   not filed). Reproduced in `tests/ssr/components/field.test.tsx`; the hydration spec records it.
3. **Pitfall: `FieldError match={true}` (or a bare `match`) shows always**; an app error is
   `match={!!error}` beside `invalid` (map notes it).
4. **Gap component for the dispatcher to schedule: a styled Separator.** The old `FieldSeparator`
   scenarios (a plain rule between fields, and a rule broken by "or" masked by the page
   background) wait for it; the replacement path is a styled Separator component (UI SDK's
   Separator with FF's look and an optional label), not a Field part.
   The scenarios are kept here: old story `fluid-field-parts--orientation` (`<FieldSeparator />`,
   `<FieldSeparator label="or" />`, 20px tall, 1px `colors.border` rule at 50%, label padded 8px on
   `colors.background`) and its test line "a separator is a rule, with text breaking it".
5. **Hand-overs for the dispatcher's cards** (and the Checkbox card frame; all in "Contract for
   controls in a Field"):
   - NumberInput: the number steppers of the old `FieldInput type="number"` (minus/plus glyph
     buttons, outside the tab order, `step="any"` steps by 1 within min/max, disabled with the
     field; old tests "steppers step the value…", "step=\"any\" steps by 1 within min", "a
     disabled field disables its buttons").
   - The file control: the file glyph of `FieldInput type="file"` (leading file icon, muted text
     until a file is picked; old test "a file input has a file icon and muted text until a file is
     picked").
6. **Pitfall: a control in a disabling `<fieldset>` is disabled natively** (`toBeDisabled()`, not
   the `disabled` property); the legacy Checkbox no longer dims in a disabled legacy Fieldset
   until its rebuild.
7. **Diagnostics:** the hydration server logs Solid's `SERVER_WRITE` from `SelectContent` for a
   Select in a server-rendered Field (known: `upstream/select-ssr-open-content.issue.md`); the
   hydration fixture holds a Switch.
8. **Resolved: the two harness self-tests** that read fixed names (`scripts/migration-lints.test.mjs`
   "DOM contract: the generated files are fresh…" and the Field card's `select` dependency) now
   read the repository's files and compositions (`origin/next` 3d226e0f, eb2f704a, merged here):
   `bun run test:stylex-vars` passes (198, 0 failed).
9. **Field timings under conventions §4:** colour fades `colorFade` (FF 80ms), error enter the
   `moderate` spring tokens (the old JS collapse), tick draw `fastDuration` (FF 0.08s). No ratio
   was needed; the error's old exit (0.12s, `moderateExit`) waits for Deferred 2.
10. **The control frame is a shared piece** added under the dispatcher's authorisation (public
    since 2026-11-14: `src/primitives/control-frame.tsx`, `src/styles/control-frame.stylex.ts`, listed in
    the `files` of Field's and Select's DOM contracts). Each next control that joins it adds its
    DOM contract's `files` entry. `@stylexjs/no-lookahead-selectors` (on in `vite.config.ts`)
    forbids `stylex.when.descendant` / `anySibling`, so the frame reads its control through a
    plain `:has(> [data-frame-control]…)` and one Glaze attribute; a marker-based read would need
    the rule relaxed for `:has()`, which raw `:has()` strings already use.
11. **Pitfall (StyleX compiler):** a `stylex.props()` argument the compiler can follow into an
    arrow function whose body it cannot evaluate (`design.reserveMessage() > 0 && …` where
    `design.reserveMessage` calls a module arrow) aborts the build ("Unsupported expression:
    Identifier") instead of falling back to run time. Pass such a value as a function parameter
    (Field's `fieldProps(lines, props)`). Likewise a dynamic style whose body reads a token
    (`calc(${n} * ${size.captionLine})`) fails when called from another file: Field sets
    `--field-reserve-lines` instead.
12. **Pitfall (Solid 2):** `createContext(undefined)` throws on a read without a provider; an
    optional context is `createContext<T | null>(null)`.

## Geometry against `origin/next` (implementer)

Every rect (control box, glyphs, buttons, links, switches, and each text node's own box) of the
story pairs, `origin/next`'s Storybook build against this branch's, at 0.5px. First pass: 18
pairs; the restored designs were equal (Basic, Playground, MultipleFields, ErrorState, Messages
before and after an invite error, MultipleErrors, the three Fieldset stories, the sign-up pattern
before and after Name's error and both ticks). Decorations vs the old `Extras`: the fields under
Email sit 20px lower because the description now shows beside the error (R33, accepted).

Second review, re-measured with the script below (the reviewer's numbers reproduce exactly):

- **NestedFieldset** (`fluid-field-parts--nested-fieldset` → `fluid-field--nested-fieldset`):
  Mentions x +6 / y −9.72, Replies x +6 / y −29.72 (the first pass's "+18px" was wrong). Cause:
  the old rows were not Fields but the Ark `Checkbox label=…`, whose own row is a 40px padded
  `<label>` (12px inset, 16px box, 8px gap: text at x 100, centered in 40px; rows 52px apart).
  The new rows are horizontal Fields with a Switch (34px + 8px gap: text at x 106, 20px rows 32px
  apart): +6 = 106 − 100; −9.72 = the 20px row's text top (228) against the 40px row's (237.72);
  Replies loses one more 20px (40 − 20). **Accepted change** until Checkbox is rebuilt: the
  scenario is a field set of choice rows, and the Checkbox row's look is the Checkbox task's
  (Deferred 3, the contract's Checkbox hand-over); re-run this pair then.
- **LabelAction**: the old reveal scenario is **fixed**: the story's Password has its reveal
  action again (`FieldControl action`, eye / eye-off, `pressed`), and the "Show password" button
  and its glyph are equal to the old PasswordInput's (324,170 16×16). "Where is my code?": its text
  is equal (0.5px); its element is y −2 / 16 → 20px tall: the old story's app markup was an
  unstyled inline `<a>` (content box 16px), every `FieldLabel action` is now drawn as the link
  button "Use phone" already was (its 20px line, equal to the old "Use phone"). **Accepted
  change** (one look for every label action). "Recovery code" text w −21 / h −4: the visually
  hidden label (1px clip, nothing drawn) now has the label's 13px font instead of the browser's
  16px. "0": the story's readout element (old `<output>`, new `Readout`), not Field.
- **Forced colors**: `origin/next`'s frame had no edge at all under forced colors (a box-shadow
  ring, which forced colors drops; no `forced-colors` rule in its `field.stylex.ts` or
  `field-frame.tsx`). The 1px `CanvasText` outline (2px `Highlight` on focus) is an **accepted
  change**, R20; spec "forced colors" (2 tests).

The script (Node, Playwright's Chrome for Testing; serve both `storybook-static` folders, e.g.
`python3 -m http.server 25181` in an `origin/next` worktree's build and `25182` in this
branch's; optional third argument: JSON `[[oldId, newId], …]`):

```js
// node field-geometry.mjs http://127.0.0.1:25181 http://127.0.0.1:25182
import { chromium } from 'playwright'

const [oldBase, newBase, list] = process.argv.slice(2)
const pairs = list
	? JSON.parse(list)
	: [
			['fluid-field-parts--nested-fieldset', 'fluid-field--nested-fieldset'],
			['fluid-field--label-action', 'fluid-field--label-action'],
		]
const collect = () => {
	const out = {}
	const add = (key, r) => {
		if (!key || r.width === 0) return
		let k = key
		for (let n = 2; out[k]; n++) k = `${key} #${n}`
		out[k] = { x: r.x, y: r.y, w: r.width, h: r.height }
	}
	const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
	for (let node; (node = walker.nextNode());) {
		const text = node.textContent.trim()
		if (!text || node.parentElement.closest('script, style')) continue
		const range = document.createRange()
		range.selectNodeContents(node)
		add(`text "${text.slice(0, 30)}"`, range.getBoundingClientRect())
	}
	const parts =
		'input:not([type=hidden]), textarea, select, button, a, [role=switch], [role=checkbox], svg'
	for (const el of document.querySelectorAll(parts)) {
		const name =
			el.getAttribute('aria-label') ||
			el.labels?.[0]?.textContent.trim() ||
			el.textContent.trim().slice(0, 30) ||
			el.getAttribute('name') ||
			''
		const role = el.getAttribute('role')
		add(
			`${el.tagName.toLowerCase()}${role ? `[${role}]` : ''} "${name}"`,
			el.getBoundingClientRect(),
		)
	}
	return out
}
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } })
const shoot = async (base, id) => {
	await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`)
	await page.waitForSelector('[data-ready], [data-slot], input', {
		timeout: 15000,
	})
	await page.evaluate(() => document.fonts.ready)
	await page.waitForTimeout(500)
	return page.evaluate(collect)
}
for (const [oldId, newId] of pairs) {
	const a = await shoot(oldBase, oldId)
	const b = await shoot(newBase, newId)
	console.log(`\n## ${oldId} → ${newId}`)
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const o = a[key]
		const n = b[key]
		if (!o || !n) {
			console.log(`${o ? 'only old' : 'only new'}: ${key}`)
			continue
		}
		const d = ['x', 'y', 'w', 'h']
			.map((k) => [k, +(n[k] - o[k]).toFixed(2)])
			.filter(([, v]) => Math.abs(v) > 0.5)
		if (d.length)
			console.log(`${key}: ${d.map(([k, v]) => `${k} ${v}`).join(', ')}`)
	}
}
await browser.close()
```

## Commands (implementer)

Second review round (after merging `origin/next`; the gate rows re-run after a second merge that brought in Accordion):

| Command                                                                                                                                                                   | Exit | Counts                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run migration:regen`                                                                                                                                                 | 0    | ledger 297 files                                                                                                                      |
| `bun run typecheck`                                                                                                                                                       | 0    | 5/5 programs                                                                                                                          |
| `bun run lint`                                                                                                                                                            | 0    | ledger 297 (111 Ark importers), 6 rebuilt, DOM contract clean, dead code clean                                                        |
| `bun run test:stylex-vars`                                                                                                                                                | 0    | 198 passed, 0 failed                                                                                                                  |
| `bun run skill:check`                                                                                                                                                     | 0    | 78 modules                                                                                                                            |
| dev: field spec + contract + pending-values/field                                                                                                                         | 0    | 52 passed, 2 skipped (production-only leak checks)                                                                                    |
| dev: field, field contract, pending-values/field, select spec, select contract                                                                                            | 0    | 113 passed, 5 skipped                                                                                                                 |
| `bun run storybook:build`                                                                                                                                                 | 0    |                                                                                                                                       |
| production: field spec + contract + pending-values/field + `pending-values.spec.ts`, select (+contract), switch (+contract), signup-form, dialog, fieldset, form-controls | 0    | 167 passed, 1 skipped                                                                                                                 |
| `bun run test:ssr`                                                                                                                                                        | 0    | 204 passed (a first run timed out once at 5s importing the studio module in `select.test.tsx`; green on re-run, untouched by this PR) |
| `bun run test:ssr:hydration`                                                                                                                                              | 0    | 15 passed                                                                                                                             |
| `GLAZE_SWEEP_ONLY='^fluid-field--' bun run test:diagnostics`                                                                                                              | 0    | 22 stories, 0 findings                                                                                                                |
| `bun run verify:consumers`                                                                                                                                                | 0    | packed consumer and headless consumer passed                                                                                          |
| mutations (see Mutations)                                                                                                                                                 | —    | 15 breaks, all red                                                                                                                    |
| geometry script (see Geometry) against an `origin/next` build                                                                                                             | —    | NestedFieldset and LabelAction re-measured; differences explained above                                                               |

First pass:

| Command                                                                                                                                                                                                         | Exit | Counts                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------- |
| `bun run migration:regen`                                                                                                                                                                                       | 0    | ledger 299 files                                                  |
| `bun run typecheck`                                                                                                                                                                                             | 0    | 5/5 programs                                                      |
| `bun run lint`                                                                                                                                                                                                  | 0    | ledger 299 (113 Ark importers), DOM contract clean                |
| `bun run test:stylex-vars`                                                                                                                                                                                      | 1    | 196 passed, 2 failed: harness self-tests (Gaps 9)                 |
| `bun run skill:check`                                                                                                                                                                                           | 0    | 78 modules                                                        |
| dev: field spec + contract + pending-values/field                                                                                                                                                               | 0    | 43 passed, 2 skipped (production-only leak checks)                |
| `bun run storybook:build`                                                                                                                                                                                       | 0    |                                                                   |
| production: the same + `pending-values.spec.ts`                                                                                                                                                                 | 0    | 47 passed (3 runs); "hover fills …" 10/10 with `--repeat-each 10` |
| `bun run test:ssr`                                                                                                                                                                                              | 0    | 203 passed                                                        |
| `bun run test:ssr:hydration`                                                                                                                                                                                    | 0    | 14 passed                                                         |
| `GLAZE_SWEEP_ONLY='^fluid-field--' bun run test:diagnostics`                                                                                                                                                    | 0    | 18 stories, 0 findings                                            |
| production: signup-form, dialog, fieldset, form-controls, select (+contract), switch (+contract), root-provider-forms, foundations-form, password-input, editable, fluid-hover-targets, pagination, style-merge | 0    | 142 passed, 1 skipped                                             |
| `bun run verify:consumers`                                                                                                                                                                                      | 0    | packed consumer and headless consumer passed                      |
| geometry: 18 story pairs against `origin/next` (0.5px)                                                                                                                                                          | —    | restored designs equal; differences listed under Geometry         |
