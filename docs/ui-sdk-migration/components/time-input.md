# Time Input on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack. New in Glaze: the old date picker's time field was not a component of its own; UI
SDK's Time Input is an atomic control, so it is one here.

| Field        | Value                                                                              |
| ------------ | ---------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/time-input`                                                         |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/time-input.md`                         |
| Files        | `src/{primitives,stylex,components}/time-input.ts(x)`; raw styles are Date Input's |

## Shape

```tsx
<Field>
	<FieldLabel>Meeting time</FieldLabel>
	<TimeInput hourCycle={24} min="09:00" max="17:30" />
</Field>
```

- Date Input's shape on UI SDK's time entry: one export, `children` withheld, the root is the
  control frame's box in group mode, the segments share Date Input's styles.

## Scenarios

| Inherited scenario                                               | Now                                                                    |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| (date-picker) Time, Clock24                                      | stories Default, Clock                                                 |
| (date-picker) typing 1130 lights the nearest slot; Enter commits | dropped: the slot list was the old picker's; spec "typing 230 then P…" |
| (date-picker) arrows walk the slots and keep focus in the field  | contract (arrows step a segment)                                       |
| (date-picker) the time ranges, durations and widths              | dropped: mechanism of the old picker                                   |

## Gaps

- `checkPattern` has no spinbutton pattern; the contract states the rules.
