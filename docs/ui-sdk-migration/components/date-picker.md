# Date Picker on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack.

| Field        | Value                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/date-picker`                                                                                |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/date-picker.md`                                                |
| Files        | `src/{primitives,stylex,components}/date-picker.ts(x)`, `src/styles/date-picker.stylex.ts`, and Calendar's |

## Shape

```tsx
<Field>
	<FieldLabel>Due date</FieldLabel>
	<DatePicker clearable value={v()} onValueChange={(next) => setV(next)} />
</Field>
<DatePicker mode="range" months={2} label="Check in" endLabel="Check out" presets={presets} />
```

- One export: UI SDK's root props verbatim, `children` withheld. Glaze renders the control frame's
  box (the input, or a range's two with a dash, Clear while there is a date, a Field's tick, the
  calendar trigger) and the panel: the popover surface with the Calendar's header and grids
  (`stylex/calendar`) and the `presets` under them. The panel is anchored to the box, 6px below,
  start-aligned; UI SDK makes it a sheet on small touch screens.
- Data props: `label` / `endLabel` (the inputs' names where no Field labels them), `placeholder` /
  `endPlaceholder`, `clearable` / `clearLabel`, `triggerLabel` (UI SDK names the trigger by the
  date otherwise), `presets` (`{ label, value }`).
- The enter and exit are the popover's CSS on `data-starting-style` / `data-ending-style`; the
  contract's exit row fails with the transition removed (checked).
- The value and the month shown are separate (UI SDK): a controller's `setValue` keeps the month;
  the Controller story calls `setMonth` too.
- `previousLabel` / `nextLabel` name the calendar's arrows, as on Calendar.

## Scenarios

| Inherited scenario                                                                   | Now                                                                                                                     |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Default, Empty, Open, Range, Presets, Compact, Invalid, Disabled, InAForm, Months    | stories Default, Empty, Open, Range, Presets, Compact, Invalid, Disabled, Form; Range has two months                    |
| AmbientLocale, Korean                                                                | story Locale (German through `lang`, and right to left)                                                                 |
| RootProvider                                                                         | story Controller                                                                                                        |
| Composition                                                                          | story ComposedFromTheLayers                                                                                             |
| BookedPrices                                                                         | story Bounds (`min`, `max`, unavailable weekends); prices are Calendar's `dayDetail`                                    |
| opens with focus on the selected day; a pick closes and returns focus                | contract                                                                                                                |
| Escape closes and returns focus to the trigger                                       | contract (with the exit played in full)                                                                                 |
| clear empties the value                                                              | spec "Clear empties the value, focuses the input…"                                                                      |
| disabled: the trigger is inert, no clear                                             | spec, contract                                                                                                          |
| an error marks the field invalid and shows under it                                  | spec (a Field's `invalid` and `FieldError`)                                                                             |
| two clicks pick a range across two months, then it closes                            | spec                                                                                                                    |
| Escape mid-pick restores the range                                                   | Calendar's spec and contract (the same parts)                                                                           |
| presets set the range and show as pressed                                            | spec (under the calendar, not beside it)                                                                                |
| the field submits ISO 8601                                                           | spec "a form submits ISO dates…"                                                                                        |
| a pick holds 200ms, then closes; a new pick during the hold cancels the close        | dropped: UI SDK closes on the pick                                                                                      |
| the date keeps one width; too narrow, the time moves under the date                  | dropped: the old build's layout                                                                                         |
| Time, TimeRange, Clock24, OpenTimeRange, every time-slot and duration scenario       | dropped: UI SDK's date picker has no time; TimeInput sits beside it                                                     |
| Ghost, NotClearable, Narrow, Stacked, StaysOpen, Today, MultipleInAForm, RangeInline | dropped: variants of the old build; `closeOnSelect={false}` is UI SDK's; several dates are Calendar's `mode="multiple"` |

## Gaps

- No hint (`DatePickerHint`) in the pre-bound picker: a Field's description does that job; the
  primitive has it.
- The panel's placement is fixed (below the box, start-aligned); another placement uses the
  primitive.
