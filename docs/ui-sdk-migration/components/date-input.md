# Date Input on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack.

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/date-input`                                                                                        |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/date-input.md`                                                        |
| Files        | `src/{primitives,stylex,components}/date-input.ts(x)`, `src/styles/date-input.stylex.ts` (shared with Time Input) |

## Shape

```tsx
<Field>
	<FieldLabel>Start date</FieldLabel>
	<DateInput
		name="start"
		min="2026-01-01"
		value={v()}
		onValueChange={(next) => setV(next)}
	/>
</Field>
```

- One export: UI SDK's root props verbatim (`render` included), `children` withheld; Glaze renders
  the segments through UI SDK's state function (a keyed `<For>`, as its page shows) and a Field's
  success tick at the box's end.
- The root is the box: the control frame's new **group mode** (a box that is itself the control,
  reading its own `data-invalid` / `data-disabled` and `:focus-visible` inside). Segments sit flush
  in tabular figures and fill while focused; the text between them and placeholders are muted.

## Scenarios

| Inherited scenario                                            | Now                                                                                          |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Default, Empty, Invalid, Disabled, RootProvider               | stories Default, Empty, Invalid, Disabled, Controller                                        |
| Details                                                       | story DateTime (granularity); Locale                                                         |
| Range                                                         | dropped: UI SDK's Date Input is one date; a range is two inputs or DatePicker `mode="range"` |
| segments are labelled spinbuttons edited by the keyboard      | contract                                                                                     |
| a press in the box focuses the first segment                  | spec "a press on the box or its label…" (UI SDK focuses the nearest)                         |
| range shows two groups; error and disabled reach the segments | spec (invalid, disabled); range dropped                                                      |
| Ark callbacks pass through with their details                 | dropped: mechanism; `onValueChange(value, details)` in the Default story's readouts          |

## Gaps

- `checkPattern` has no spinbutton pattern; the contract states the rules.
