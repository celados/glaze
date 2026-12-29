# Calendar on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack.

| Field        | Value                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/calendar` (the same parts are exported by `@ui-sdk/solid/date-picker`)                         |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/calendar.md`                                                      |
| Files        | `src/{primitives,stylex,components}/calendar.ts(x)`, `src/styles/calendar.stylex.ts` (shared with DatePicker) |

## Shape

```tsx
<Calendar
	mode="range"
	months={2}
	unavailable={booked}
	value={v()}
	onValueChange={(next) => setV(next)}
/>
```

- One export: UI SDK's root props verbatim, `children` withheld; Glaze renders the header
  (Previous, the heading, Next with chevrons that turn right to left) and a grid per month
  (`months`), which wrap under each other when they do not fit. `dayDetail` draws a short text
  under a day's number (a price); the day's name stays its date.
- The day is UI SDK's focusable `<td>`: it carries the focus ring and a marker. Glaze's band span
  (a range's middle, half a cell at each end, the lighter proposal) and mark span (the number, the
  solid fill when selected) inside it read its state, so nothing clips the focused element.
- `stylex/calendar` is also DatePicker's popup calendar.
- `previousLabel` / `nextLabel` name the arrows (UI SDK's names otherwise, translated where UI SDK has the locale).

## Scenarios

| Inherited scenario                                                          | Now                                                                                     |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Single, Range, TwoMonths, Booked, DayDetail, Compact, NoOutsideDays         | stories Single, Range, TwoMonths, Booked, DayDetail, Compact (with outside days hidden) |
| Stacked, AutoNarrow                                                         | the months wrap when narrow; no option (UI SDK has none)                                |
| WeekNumbers; week numbers are ISO 8601                                      | dropped: UI SDK has no week numbers                                                     |
| Fill; fill stretches the columns                                            | dropped: cells are the control height                                                   |
| Calendar marks today in UTC on the server                                   | hydration: today from the `today` prop (UI SDK reads the client's day otherwise)        |
| a pick fills the day and keeps its regular weight                           | spec "a pick fills the day…" (today is the bold one)                                    |
| starts on the first pick and ends on the second; the band                   | spec "a range starts on the first pick…"                                                |
| Escape before the end puts the previous range back (from any part)          | spec, contract                                                                          |
| the replaced range fades out as a ghost; the proposed end glides            | dropped: the old build's motion; the band and preview are colors                        |
| booked days struck through, disabled and announced; a range never spans one | spec "booked days…" (UI SDK disables the days past a booking until the range ends)      |
| a day detail sits under the number                                          | spec                                                                                    |
| one month shows its neighbours muted; showOutsideDays={false} hides them    | spec "compact days…; outside days can be hidden"                                        |
| two months never draw a date twice; arrows cross; move as one grid          | spec "two months…"; contract (arrows)                                                   |
| compact days are 32px                                                       | spec: compact is the compact control height (28px)                                      |
| a month change slides the panels                                            | dropped: the old build's motion                                                         |

## Gaps

- `checkPattern` has no grid or date-picker pattern; the contract states the APG example's rules.
- No pending-values case of its own (exempt): DatePicker's case covers the same parts.
