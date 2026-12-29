# Label on UI SDK

Batch `next-batch/leftovers` (twin: Progress, files and typing), UI SDK 0.1.0-beta.2 through the
repack. New in Glaze: no Ark/Zag predecessor.

| Field        | Value                                                                          |
| ------------ | ------------------------------------------------------------------------------ |
| UI SDK entry | `@ui-sdk/solid/label`                                                          |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/label.md`                          |
| Files        | `src/{primitives,stylex,components}/label.ts(x)`, `src/styles/label.stylex.ts` |

## Shape

```tsx
<Label for="speed">Shipping speed</Label>
<RadioGroup id="speed">…</RadioGroup>
<Label><Switch />Dark mode</Label>
<Label for="name" muted>Project name</Label>
```

- UI SDK names any control its `for` points at (a radio group, a slider's thumb) and lets a press
  reach it; Glaze draws FF's control label (body size, the ink; `muted` is the Field label's ink)
  and lays a wrapped control and its text out in a row. `children` stays: it is the label's text,
  or the control it wraps. Inside a Glaze `Field`, the field's label does this.

## Scenarios

| Scenario (UI SDK page)                                 | Test                |
| ------------------------------------------------------ | ------------------- |
| Names a native input; a press focuses it               | contract            |
| Names a radio group; a press focuses its checked radio | contract; hydration |
| Names a slider's thumb; a press focuses it             | contract            |
| A press toggles a switch beside it or inside it        | contract            |
| A disabled group's label moves no focus                | contract            |
| A double click selects no text                         | spec                |
| Native attributes, `class`, `style`                    | spec                |
| Composed from the layers                               | spec                |

## Gaps

- Closed 2026-11-15: UI SDK's label page has no Data Attributes section; `scripts/ui-sdk-dom.mjs`
  now reads its Styling line "It has a `data-slot` of `label`", so `dom-contract/label.json`
  builds on a `label` entry and the exemption is gone.
