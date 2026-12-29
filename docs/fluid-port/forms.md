---
type: Reference
title: 'Fluid port: field, checkbox, pin input, clipboard (reorg wave 1)'
status: active
description: >
  The form primitives: which FF component each one
  ports, what Glaze added in FF's visual language where FF has nothing, and
  the old components they replaced.
when: >
  Reviewing, re-porting or extending Field, Checkbox, PinInput or Clipboard, or
  deciding whether a form control belongs in one of them.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T18:00:00+08:00 }
---

# Sources and replacements

| Module (Ark slot) | FF source                                                                           | Glaze additions                                                                                                                                                                                                                     | Replaced                                      |
| ----------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `field`           | `registry/default/input-group.tsx` (InputGroup, InputField) → `FieldGroup`, `Field` | success tick, `trailingIcon`, `trailing` slot, animated `description`/`error` row, `reserveMessage`, uncontrolled `defaultValue`, standalone use; compound `FieldRoot`/`FieldInput`/`FieldTextarea`/`FieldSelect`/… on the same box | beUI `Input` (Solid, React), GPT `Field` skin |
| `checkbox`        | `registry/radix/checkbox-group.tsx` (CheckboxGroup, CheckboxItem)                   | standalone `Checkbox` (row or bare square), indeterminate dash, uncontrolled `defaultChecked`                                                                                                                                       | beUI `Checkbox` (Solid, React)                |
| `pin-input`       | none                                                                                | `PinInput` on Ark PinInput                                                                                                                                                                                                          | beUI `OTPInput` (Solid, React)                |
| `clipboard`       | `registry/default/input-copy.tsx` (InputCopy) → `Clipboard`                         | none                                                                                                                                                                                                                                | GPT `Clipboard` compound (Solid, React)       |

Export names follow Ark (#46 decision 2). The fixture case ids keep FF's names
(`fluid-input-group`, `fluid-input-copy`, `fluid-checkbox-group`) because the
reference fixture renders them; the stories are `Fluid/Field`, `Fluid/Checkbox`,
`Fluid/Clipboard`, `Fluid/Pin input`. Glaze-only states are `glazeOnly` stories
over `stories/previews/fluid-fixture-forms.tsx`.

# Design derivations (no FF counterpart)

- **Field message row.** FF mounts its error with no motion. The row reuses FF
  motion that exists elsewhere: the measured-height collapse of FF's sidebar
  groups (`moderate` spring in, its exit tween out, opacity along), and a text
  swap fades on `fast`. The row keeps the leaving text until it has closed. An
  error replaces the description in the same row and takes FF's error style.
- **Field success.** FF input-copy's check (`pathLength` 0 → 1 over 0.08s
  easeOut, drawn by hand as in `swap.ts`), in `colors.success`, at the trailing
  edge; it replaces `trailingIcon` and hides while `error` stands.
- **Field compound parts.** The composed field picks its state in JS (the group
  decides the nearest field); a compound control carries the same states as
  pseudo-classes on itself (`:hover` for the nearest pick, `:focus`,
  `[data-invalid]`), so `FieldTextarea` and `FieldSelect` look like `Field`.
- **Standalone checkbox.** FF ships only the group. A labelled `Checkbox` is one
  group row on its own: the group's hover (`colors.hover`) layer painted on the
  row, label muted to foreground and semibold when checked, no selected tint
  (checked is not selected: a checkbox list or tree must not read as selected
  rows), the group's ring as a 1px outline 1px outside. A bare
  square (no label, a table's selection column) carries the selected tint itself
  when checked, since there is no row to tint. The mixed state draws a dash with
  the tick's motion (`attachFluidCheck`).
- **Pin input.** Each cell is the FF field box made square on the control
  height, with FF's hover, focus-lift and error states. A cell keeps the 1px
  `border` ring at rest (FF's disabled-field ring) because a row of frameless
  cells cannot show where they are; focus darkens it to `borderStrong`, the
  step FF uses for the hovered checkbox square. Label and message have no inset
  (the cells have a visible edge).

# Field parts, hairline inputs and choice cards (FF 0ce60cc, d33a312)

FF added `field.tsx` (Field, FieldSet, FieldLegend, FieldGroup, FieldContent, FieldLabel,
FieldTitle, FieldDescription, FieldSeparator, FieldError), `input.tsx`, `textarea.tsx` and a
standalone `radix/checkbox.tsx`, and moved `InputField` onto the Select trigger's hairline. Glaze
maps them onto Ark Field rather than duplicating machines, and keeps the styled-layer rule (data
props, not children slots; free-form composition stays in the parts):

| FF                                   | Glaze                                                                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `Field` (layout block)               | `FieldRoot` with `orientation` (`vertical`, `horizontal`, `responsive`); Glaze's `Field` stays the composed `InputField` |
| `FieldSet`, `FieldLegend`            | `Fieldset` (`legend`, `legendVariant: 'legend' \| 'label'`)                                                              |
| `FieldGroup`                         | `FieldGroup` (also the 12px stack; now a `field-group` container for `responsive`)                                       |
| `FieldContent`, `FieldTitle`         | `FieldContent`, `FieldTitle` (new)                                                                                       |
| `FieldLabel`                         | `FieldLabel`; around a whole `FieldRoot` it is a choice card (CSS `:has`, no JS probe)                                   |
| `FieldDescription`                   | `FieldHelperText` (Ark links it through `aria-describedby`)                                                              |
| `FieldError`                         | `FieldErrorText` (circle-alert lead, `errors` array when there are no children)                                          |
| `FieldSeparator`                     | `FieldSeparator` with a `label` data prop instead of children                                                            |
| `Input` (number steppers, file icon) | `FieldInput` (`type="number"` and `type="file"`); the Ark-machine `NumberInput` is unchanged                             |
| `Textarea` (ten-line cap)            | `FieldTextarea` / `input({ multiline })` on `field-sizing: content`                                                      |
| `Checkbox` (standalone square)       | `Checkbox` without `label`, now lit by its field row or choice card                                                      |

- **Hairline.** Every text frame (Field, PasswordInput, NumberInput, TagsInput, DateInput, Editable,
  the compound controls and `input()`) keeps a fixed 1px `border` ring at rest, the `hover` fill, and
  a neutral foreground/40 ring on focus that wins over the invalid ring. Labels, descriptions and
  errors sit flush with the box (no `fieldPx` inset); errors lead with a circle-alert glyph. The
  `outlined` option is gone: the ring is always there (migration: delete it).
- **Choice card.** `FieldLabel` around a `FieldRoot` is a block with the container radius and the
  ladder padding. It rings on keyboard focus of the control inside (the checkbox's own ring steps
  aside), keeps a foreground/40 border while a box inside is checked, and lights the checkbox when
  hovered anywhere, except a disabled or invalid one. Enter toggles a checkbox in a card, as Space
  does; a plain checkbox leaves Enter to its form. FF reads the card with `has-[]`; Glaze marks it
  with `[data-field-label]` and a `:has(> [data-field-root])` style, so a plain label is not a card.
- **Layout.** 4px stacked, 12px between fields in a group, the ladder gap side by side. A control
  beside a `FieldContent` aligns to its first line (a sibling-marker offset on the bare checkbox).
  The root is announced as a group only when named, which Glaze does by replacing Ark's
  `role="group"` through the root's `render`.
- **Not ported.** FF's `*:w-auto` rule for responsive fields (a control drops its full width in a
  row): a Glaze control keeps `width: 100%`, so a responsive row suits switches, checkboxes and
  selects; and FF's React `useEffect` DOM scan that wires `aria-describedby`, which Ark's field
  ids already do.

# Decisions

- **`password-input` and `number-input` stay separate Ark slots.** Each has its
  own Ark machine (visibility and password-manager hints; parsing, stepping,
  scrubbing), so folding them into `Field` would re-implement a machine or hide
  Ark's API. Wave 2 built them, with TagsInput, DateInput and DatePicker, on
  `Field`'s own frame (`src/components/internal/field-frame.tsx`, [inputs](inputs.md)).
- **`onChange`.** `Field` reports `onChange(value)` (FF's InputField).
