# Meter on UI SDK

Batch `next-batch/leftovers` (twin: Progress), UI SDK 0.1.0-beta.2 through the repack. New in
Glaze: no Ark/Zag predecessor.

| Field        | Value                                                                          |
| ------------ | ------------------------------------------------------------------------------ |
| UI SDK entry | `@ui-sdk/solid/meter`                                                          |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/meter.md`                          |
| Files        | `src/{primitives,stylex,components}/meter.ts(x)`, `src/styles/meter.stylex.ts` |

## Shape

```tsx
<Meter value={68} color="warning">
	<MeterLabel>Storage used</MeterLabel>
	<MeterValue />
	<MeterTrack>
		<MeterIndicator />
	</MeterTrack>
</Meter>
```

- UI SDK's flat composition as it is: the root is a two-column grid, so the label and the value
  share the first row and the track spans the next, with no wrapper.
- Progress's capsule: a 6px track in the ink at 15%, a full-size fill slid to UI SDK's
  `--meter-value` on the `moderate` spring (a CSS transition; none under reduced motion), from
  the right under an ancestor `dir="rtl"`. `color` takes the fill. No JavaScript motion, no
  announcement (a meter has no live value; UI SDK's root reads it on demand).

## Scenarios

| Scenario (UI SDK page)                          | Test                                          |
| ----------------------------------------------- | --------------------------------------------- |
| Named by its label, reads its value             | contract; hydration                           |
| The value part shows the formatted value        | spec                                          |
| The indicator is as wide as the value           | spec (the fill's share)                       |
| A new value updates the meter; the fill springs | contract; spec at 1× and 5× against the token |
| A unit format; a value label                    | contract                                      |
| Above the maximum reads as the maximum, fills   | contract; spec                                |
| Right to left; reduced motion; colors           | spec                                          |
| Native attributes, `aria-label`                 | contract; spec                                |
| Composed from the layers; leaks; pending value  | spec; pending-values pair                     |

## Gaps

- The page lists no part table but the root's (the slots are named by example), so the label,
  value, track and indicator slots are `observed` in the DOM contract.
