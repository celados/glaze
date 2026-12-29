# Timeline on UI SDK (the old Steps)

Batch `next-batch/controls` (style-only, twin `stylex/badge`), UI SDK 0.1.0-beta.2 through the
repack. Ark's Steps has no UI SDK twin; UI SDK's Timeline with a `status` per item is a step
indicator, so Steps is rebuilt on it rather than as a style-only module.

| Field        | Value                                                                                |
| ------------ | ------------------------------------------------------------------------------------ |
| UI SDK entry | `@ui-sdk/solid/timeline`                                                             |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/timeline.md`                             |
| Files        | `src/{primitives,stylex,components}/timeline.ts(x)`, `src/styles/timeline.stylex.ts` |

## Shape

```tsx
<Timeline aria-label="Checkout" orientation="horizontal" loop={false}>
	<TimelineItem value="cart" label="Cart" status="complete" />
	<TimelineItem value="shipping" label="Shipping" status="current" />
	<TimelineItem value="payment" label="Payment" status="upcoming" />
</Timeline>
```

- `TimelineItem` is a designed row: `label` (the title, which names the item; `title` stays the
  native attribute), `time` + `datetime`, `description`, `icon` (in the marker, in place of the
  tick). `children` is withheld; free-form events (a Collapsible inside, links) use the
  primitive.
- The look: a 20px marker per item; complete is filled with the accent and ticked, current ringed
  with a semibold title, upcoming hollow with a muted title (muted, not dimmed); the connector is
  the accent after a complete step and drops on the last item (`data-last` on the item, or
  `:last-child` before hydration). Horizontal is a row of equal columns, the title under the
  marker.

## Scenarios

| Inherited scenario                                             | Now                                                                                     |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Steps First, Second, Complete                                  | story Steps (first step, midway, all complete); spec "steps in a row"                   |
| Steps Vertical                                                 | story Status (a column with time and description)                                       |
| steps not yet reached are muted, not dimmed                    | spec "a complete step is filled…, an upcoming one hollow and muted"                     |
| steps draw a connector except the last                         | spec "connectors run to the next event…; the last has none"                             |
| Steps: current step (semantics)                                | contract: `aria-current="step"`, Tab lands on it; hydration                             |
| Steps.RootProvider: an outside setStep advances                | story Status: `controller.focus()` moves focus; the step itself is the app's (`status`) |
| Steps DisabledStep; a disabled step takes no pointer input     | dropped: a step is not a trigger in UI SDK's Timeline                                   |
| a linear flow gives no step a hover; a non-linear one keeps it | dropped: wizard navigation is the app's (a pattern)                                     |
| Steps: linear navigation, completion, progressbar              | dropped: next/previous triggers and the progress bar are the app's (a pattern)          |
| Patterns/Agents/Agent Activity / Steps, thinking-steps         | not this component (agent patterns; they keep their own rows)                           |

New on UI SDK: an activity list (story Activity), app glyphs (Icons), right to left with
`loop={false}` (RightToLeft), tones (Toned), composed from the layers.

## Gaps

- No `checkPattern`: the checker has no list or feed pattern.
- No pending-values pair: Timeline takes no value (exempt in the map).
- The marker shows status to sighted people only, as UI SDK says; the stories put the status in
  the title where it matters ("Shipped, in progress"). Glaze adds no hidden status text.
