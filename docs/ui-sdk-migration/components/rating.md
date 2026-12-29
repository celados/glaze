# Rating on UI SDK

Batch `next-batch/controls` (simple controls, twin Switch), UI SDK 0.1.0-beta.2 through the repack.

| Field        | Value                                                                            |
| ------------ | -------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/rating` (`Rating`, `RatingItem`)                                  |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/rating.md` (Ark's rating-group)      |
| Files        | `src/{primitives,stylex,components}/rating.ts(x)`, `src/styles/rating.stylex.ts` |

## Shape

```tsx
<Rating aria-label="Stay" step={0.5} value={v()} onValueChange={(next) => setV(next)} />
<Rating readOnly defaultValue={4.2} getValueLabel={(v, max) => `${v} out of ${max} stars`} />
```

- Glaze renders one childless `RatingItem`; UI SDK repeats it per star. The star is painted on
  the item's `::before` layer as UI SDK's page suggests: a gradient to `--rating-fill` (which
  also follows the pointer's preview) under Lucide's star as a mask. `children` is withheld.
- UI SDK's radios (`data-slot="rating-radio"`, observed) sit over each star, take focus and show
  the browser's ring, unclipped (the mask is on the layer, not the item); a half star rings its
  half. Spec "a star's focus ring is drawn whole…".

## Scenarios

| Inherited scenario                                                | Now                                                      |
| ----------------------------------------------------------------- | -------------------------------------------------------- |
| Default, Half, ReadOnly, Disabled, Ten, InForm                    | stories of the same names (InForm → Form)                |
| a labelled radio group driven by keys, pointer and preview        | contract; spec "the pointer previews a score…"           |
| half steps follow the pointer within a star                       | spec "half stars: a press on the first half…"            |
| read-only keeps its value; disabled dims and leaves the tab order | spec and contract                                        |
| submits its value under its name                                  | spec "a form submits…"; hydration (before and after)     |
| RootProvider: setValue from outside lights the stars              | story Controller; spec                                   |
| RootProviderFieldset, other components' RootProvider specs        | dropped: other components and the Ark provider mechanism |

## Gaps

- `RatingItem` children that are elements miss their hydration keys (server nodes stay, the
  client's copies are detached, with a warning per star); Glaze paints the star without children,
  so it is not affected. Backlog line.
- UI SDK's arrows stop at the ends unless `loop`, and there is no Home/End; `checkPattern`
  expects wrapping (a `known` entry with #514's).
- An `aria-label` on a read-only rating names the image instead of `getValueLabel`.
