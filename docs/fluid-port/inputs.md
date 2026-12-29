---
type: Reference
title: 'Fluid port: number, password, tags, date input and date picker (reorg wave 2)'
status: active
description: >
  The text-entry primitives. FF has none of them;
  each is assembled from FF parts on the field's own frame. Records which FF
  part each look and motion comes from, the behavior choices on top of Ark,
  and the old components they replaced.
when: >
  Reviewing, re-porting or extending NumberInput, PasswordInput, TagsInput,
  DateInput or DatePicker, or changing the shared field frame.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T22:00:00+08:00 }
---

# Sources and replacements

| Module (Ark slot) | FF parts it is built from                                                                                                                                                                                   | Replaced                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `password-input`  | InputField frame (`registry/default/input-group.tsx`); combobox field button for the toggle; the Icon swaps recipe (`motion-guidelines.md`, `lib/docs/copy-prompt-button.tsx`)                              | GPT `PasswordInput` compound (Solid) |
| `number-input`    | InputField frame; the color picker's NumberField (`registry/default/color-picker.tsx`, Glaze `ScrubColorInput`): normal-weight tabular figures, ↔ cursor at rest, press to type, scrub, affix, pressed fill | GPT `NumberInput` compound (Solid)   |
| `tags-input`      | InputField frame, growing; combobox chips (`registry/radix/combobox.tsx` ComboboxChips, `src/motion/fluid/chips.ts`)                                                                                        | GPT `TagsInput` compound (Solid)     |
| `date-input`      | InputField frame; NumberField's figures for the segments; the checked-row fill for the focused segment                                                                                                      | GPT `DateInput` compound (Solid)     |
| `date-picker`     | FF's DatePicker (`registry/default/date-picker-core.tsx`, see [DatePicker](#datepicker)): the outline/ghost field, the time fields and their slot lists, the presets; FF's Calendar in the panel            | GPT `DatePicker` compound (Solid)    |

All five are composed components with Ark-style names (`NumberInput`, `PasswordInput`,
`TagsInput`, `DateInput`, `DatePicker`), like `Field` and `PinInput`: label, box and
message are props (DatePicker since FF's DatePicker is a field of its own, like Select:
an `aria-label` and an `error`, see [DatePicker](#datepicker)). The Ark compound parts stay available unstyled under
`@celados/glaze/headless/<slot>` for compositions the props do not cover.
`DateInput` and `DatePicker` also export `parseDate` and `DateValue`.

Review states are Storybook stories rendered straight from the component on the
review stage (`stories/fluid/*-input.stories.tsx`, `date-picker.stories.tsx`, helper
`stories/fluid/input-story.tsx` over `reviewStory`), with no Explorer fixture. Each component has
`Reference*` stories pointing Compare at the FF parts above (InputGroup, the color
picker's channels and popover, the combobox's multiple field, the card grid).
Semantic e2e runs against the stories (`bun run test:storybook`, `tests/storybook/`).

# The field frame

`src/components/internal/field-frame.tsx` is `Field`'s body made generic: label with the
semibold ghost, the frameless box (hover fill, focus lift, error tint, disabled
ring), leading and trailing glyphs that wake with the field, a trailing slot for
controls, the success tick and the animated message row. A primitive passes its
machine's Root and Label as render props and its control(s) as children, so the
label names the machine's control and every part reads the machine's context.
`Field` itself now renders through it (same DOM and states as wave 1, plus a glyph
cell around the leading icon). Additions for wave 2:

- `grow`: the box takes the chips field's geometry (top-aligned rows, `fieldPy`
  inset, height owned by the chips spring, not CSS).
- `active`: the pressed fill (`colors.active`), FF's color-picker field under the
  pointer; the number field shows it while Ark scrubs.
- `glyphButton`: the quiet button inside the box (reveal, steppers, calendar,
  clear), FF's combobox clear: `fieldInner` square, `fieldButton` radius, muted ink,
  hover and press fills, 1px focus ring.
- `index` joins any of them to a `FieldGroup`'s fluid hover.
- A Fieldset's `disabled` reaches them (`useInheritedDisabled`): the machines read
  Ark Field's context, which a composed primitive does not create. `Field` reads it
  too since wave 3, so its frame dims with the input Ark Field already disables.

# Design derivations

- **Password reveal.** FF's icon swap, not a show/hide `Show`: both glyphs in one
  `size.icon` cell, the arriving one on the `fast` tier's duration (easeOut), the
  leaving one on its exit token (easeIn), opacity, 4px blur and scale 0.6 together;
  reduced motion fades in place (`src/motion/fluid/icon-swap.ts`). The toggle is
  Ark's: not a tab stop, it keeps the input focused and the caret where it was.
- **Number field gestures.** The color picker's: at rest the whole box is a scrub
  area (↔ cursor, the input ignores the pointer); a press without 3px of travel
  edits with the text selected; travel past it scrubs. The scrub itself is Ark's
  (pointer lock, steps per pixel, the virtual cursor): `src/motion/fluid/number-field.ts`
  hands the press to Ark's scrubber part as the mousedown it listens for, so no
  second scrub machine exists. The ↔ glyph is the color picker's.
- **Tags.** The combobox's chips, row and remove button unchanged; two states FF's
  chips do not have: the keyboard-highlighted chip (Backspace from an empty input,
  arrows) takes the `active` fill and the 1px focus ring, and a chip edited in place
  becomes a chip-sized input on the chip's fill with the focus ring.
- **Date segments.** A focused segment is the selected value, so it takes the
  checked-row fill (`active`) on the chip-remove radius; placeholders and literals
  are muted.
- **Calendar.** FF's Calendar, see [Calendar](#calendar).

# Behavior choices on top of Ark

- **Enter commits a number by leaving the field**, as the color picker's channels;
  Ark clamps and formats on that blur. A controlled field's `onValueCommit`
  reports the clamped value (Ark commits from the not-yet-updated prop).
- **A scrub or a step leaves the number field at rest** (`focusInputOnChange`
  off), ready for the next scrub; typing is a press away.
- **The scrub cursor is not portaled**: Ark writes the pointer position as custom
  properties on the scrubber part, which the cursor must inherit. A transformed
  ancestor (a dialog mid-animation) would offset it.
- **The date picker's panel mounts with the open state and stays through its
  exit**, like the Popover; Ark's presence parts are not used.

# Calendar

`Calendar` (`src/components/calendar.tsx`) is FF's Calendar (`registry/default/calendar.tsx`,
FF 3699f84, craft in `skills/fluid-functionalism/references/craft.md#calendar`) on
Ark DatePicker's machine with `inline` forced; the DatePicker panel renders the same
body (`src/components/internal/calendar-body.tsx`), so there is one calendar look. Zag owns
the dates, the roving focus, the grid keys, bounds and locale; Glaze renders every
part as a div with the ARIA role Zag's props give it, so one fluid hover spans both
months (`src/motion/fluid/calendar.ts`, `src/styles/calendar.stylex.ts`).

Ported as FF draws it: the neutral selected fill (foreground cell, background
number, weight unchanged); today semibold with a 4px dot; the range as a `hover` band
per week row with 2px corners at a row's (or a hidden month's) edge and square ones
where the next row continues; the proposed end while picking is the fluid hover
highlight itself, solid, with a 1px background ring inside it, and a second layer of
the same hover carries that ring at 40% over filled days (`FluidHoverOptions.layerClasses`);
a fresh pointer session while picking starts opaque under the range start
(`fadeIn: false`, FF `FluidHoverHighlight` `fadeIn`); the press shrinks the hover fill
like a ghost Button and turns the ring solid; the replaced range fades out as a
ghost on the `moderate` exit; Escape before the second pick, from any part of
the calendar, restores the previous range (in the DatePicker popup it keeps the popup
open; the next Escape closes it); a pick that would span an unavailable day starts over from that day (FF
`excludeDisabled`); booked days are struck through and announced ", booked"; the
weekday row is 80% of a cell rounded down to whole pixels; ISO week numbers in a 0.75
cell column, Monday first; `dayDetail` under the number (aria-describedby), taking
the fill's text color on a filled day through `-webkit-text-fill-color`, which a
child's own `color` cannot override; `cellSize` (default `size.calendarCell`, 36/32),
`fill`, `orientation` (`auto` stacks two months that do not fit); the month change
slides on `moderate` (one month a third of its stride and crossfading, two months a
whole stride per month paged as one strip in a masked strip, stacked months
vertically under a sticky weekday row with FF's masks and the chevrons floating in
a mask hole), the weeks box springing between 5- and 6-week heights.

Differences, with their cause:

- **Zag pages by the months on screen.** Two months move two months per chevron
  (DayPicker moves one); the strip travels two strides, so it still reads as one.
- **Month and year views stay.** The first caption is Zag's view trigger (FF's
  caption look, a focus ring of its own), zooming out to Ark's month and year
  grids; FF has no such views. The DatePicker's former month and year selects
  (`header="select"`, `yearRange`) are gone.
- **`booked` is a predicate** (`(date) => boolean`) and `isDateUnavailable`, `min`
  and `max` stand in for FF's `available`/`disabled` matchers; those days are muted,
  not struck. Range `min`/`max` nights are not ported (Zag has no such rule).
  `CalendarRootProvider` takes no `booked`: the app's machine owns availability, so
  it rules those days out in its own `isDateUnavailable`.
- **Outside days** are not selectable (Zag's `outsideDaySelectable` default); FF's
  DayPicker would move to their month.
- **No tooltips on the chevrons**; their names are Zag's (`Switch to next month`).

# DatePicker

`DatePicker` (`src/components/date-picker.tsx`) is FF's DatePicker
(`registry/default/date-picker-core.tsx`, `registry/radix/date-picker.tsx`, FF 3699f84,
craft in `skills/fluid-functionalism/references/craft.md#date-picker`) on Ark
DatePicker's machine, with the [Calendar](#calendar) body in its panel. Ported as FF
draws it:

- **The field.** `variant="outline"` is Select's box (control height, input radius,
  1px border, `fieldMinWidth`); `ghost` drops the border and the calendar glyph for
  inline use. Its parts (the date, each time, the clear button) sit 2px inside the
  border and share one fluid hover (`createFluidHover` + `syncRows`), corners nested
  in the field's radius (`shape.input` - 3px). The group is Ark's control, so the
  popup anchors to the field; it lays out at its content's width.
- **Labels from Intl**, no date library (`src/utils/date-picker.ts`): `Wed Oct 21`,
  the year added outside the current one; a range `Oct 21 → Oct 24`, half-picked
  `Oct 21 →`. The date keeps the width of its widest label, laid out invisibly part
  by part (every weekday and month name stacked, a two-digit day) plus the
  placeholder, each part trimmed like the label. Ark's `format`, when given, formats
  each date instead (no widest form then).
- **The popup** is the Popover's surface, two levels up, on the `fast` spring (FF's
  date picker open tier), wide enough for two months and the presets. It opens on the
  selected day with focus on it; a pick holds it 200ms so the fill is seen landing,
  then closes, returning focus to the date; a range closes once its end is picked.
  Escape mid-pick restores the previous range and keeps the popup; closing mid-pick
  (Escape again, an outside press) puts the previous range back too. A range shows
  two months, stacked under one weekday row when the viewport lacks the room.
- **Presets** are a fluid hover list beside the calendar (after it in reading and tab
  order), under it when the months stack. A preset sets the value and moves the
  calendar to its first month, leaving the popup open; the one that is the value is
  pressed and semibold.
- **Times.** `time` (one `"HH:mm"`) or `timeRange` (`{ start, end }`) add editable
  fields after a divider, each anchoring its own slot list (Zag's popover places and
  dismisses it; the list is Glaze's, `src/components/internal/date-picker-time.tsx`): type
  `1130`, `11:30` or `11:30am` and the nearest slot lights and centers; Enter commits
  the typed time, arrows walk the slots, Escape drops the draft; focus never leaves
  the field (a listbox driven by `aria-activedescendant`). A walked slot is held as
  its minutes, a typed draft as text; blur, an outside press and Enter commit
  either. Enter commits only a time the user gave (typed, or a slot walked to or
  hovered), never the slot an open lights by itself; an empty or unreadable draft
  reverts, and an end at or before its start reverts and keeps the list open.
  Slots are `step` minutes apart (15); the end list starts one step after the
  start with each row's duration a step quieter in one aligned column; with no
  start it is the whole day and any end commits (the start an hour before it).
  The clock is read only when a list opens, to center it near now: nothing that
  renders depends on it. The end field shows the duration, hidden (width kept)
  while it is edited; moving the start keeps the duration. The start leads with a
  clock, the end with an arrow; the fields keep the width of the widest time the
  locale writes (one per day period, from Intl: `AM`/`PM`, `오전`/`오후`),
  `size={1}`, 16px on touch. Too narrow for one
  row, the time moves under the date (the one-row width is computed from the
  current content on either layout). The fields render while any of their props
  is defined (`time`, `defaultTime`, `onTimeChange`; the range's three, which win)
  and are controlled while the value prop is not `undefined`. Times read the
  date's locale: the `locale` prop, else the ambient LocaleProvider.
- **Forms.** `name` submits ISO 8601 local time through a hidden input:
  `2026-10-21`, `2026-10-21T11:00`, ranges and start/end times joined by `/`;
  `multiple` submits every date in that form, joined by commas.

Differences, with their cause:

- **Ark's props stay Ark's.** `value` is Zag's array, `onValueChange(details)` fires
  for every change, a half range included (FF reports complete ranges only); `open`
  and `onOpenChange` are Ark's. `closeOnSelect: false` keeps the popup open after a
  pick. The Calendar's own props (`booked`, `dayDetail`, `cellSize`, `fill`,
  `orientation`, `showOutsideDays`) sit flat beside them, as on `Calendar`, instead of
  FF's `calendarProps`: the same names move between the two components unchanged.
- **`inline` and `parse` are withheld**: a calendar in place is `Calendar` (or a
  `DatePickerRoot` with `inline`), and nothing is typed; DateInput types dates.
- **`presets` take `value: DateValue[]`** (one date or a range), and the
  `DatePickerPreset` part also takes Zag's relative presets (`last7Days`, ...).
- **Times are Glaze's own props** on top of Zag (which has none), labelled in English
  (FF's "Time", "Start time", "End time").

The parts compose the same pieces: `DatePickerRoot` (or `DatePickerRootProvider`
on a `useDatePicker()` machine) with `DatePickerTrigger` (the field, the date only),
`DatePickerContent` (the panel; a `DatePickerCalendar` and `DatePickerPresets` inside
lay out as FF's), `DatePickerCalendar` and `DatePickerPresets`/`DatePickerPreset`.
Glaze's `useDatePicker` carries the pick acknowledgment and the mid-pick restore, so
held machines behave the same. The acknowledgment works on the machine, not on
the calendar's parts: Glaze controls `open` (the app's, else its own from
`defaultOpen`), so Zag asks to close through `onOpenChange` on a selection, in
the same step as its `onValueChange`. That close waits 200ms; any other closes at
once; every value or open change cancels a waiting close. A keyboard pick or Ark's
raw cell triggers acknowledge the same way, and `closeOnSelect: false` never
closes.

Migration from the field before 2026-10 (no compatibility shims):

- The typed field is gone: `label`, `labelHidden`, `labelAction`, `icon`,
  `trailingIcon`, `index`, `description`, `success`, `reserveMessage`, `outlined`,
  `inputLabels` and `inline` on `DatePicker` have no replacement; name the field
  with `aria-label`, keep `error`, type dates with `DateInput`, place a calendar with
  `Calendar`.
- `DatePickerFooter`, `DatePickerFooterRow`, `DatePickerSummary` and
  `DatePickerClear` are removed: the field's clear button clears, and a
  `DatePickerPreset value={[]}` clears an inline calendar.
- `DatePickerPresets` lost `orientation` and `DatePickerPreset` lost `row`: presets
  are always FF's list; put them in `DatePickerContent` beside `DatePickerCalendar`
  (not in the calendar's children).
- `DatePickerTrigger`'s `label` is the field's `aria-label`; native attributes now
  land on the field group, not the button.

# Server rendering

The field is block content: inline in a sentence, wrap it in a `<div>` (a `<p>`
around it breaks server rendering, as any `<div>` in a `<p>` does).
