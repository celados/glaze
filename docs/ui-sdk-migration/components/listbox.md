# Listbox on UI SDK

> List batch (2026-11-15, `next-batch/lists`): the look is `listboxStyle()` / `listboxStyleList()`;
> the component imports public layers only, and `stories/fluid/listbox-composed.tsx` builds it from
> the public layers ("Composed from the layers").

An always-visible list of options. UI SDK owns roles, selection, focus (roving tab stop), typeahead and the controller; Glaze adds the box, Select's rows, merged neighbour fills in multiple selection and an optional `maxHeight` scroller.

| Field            | Value                                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/listbox` (0.1.0-beta.2-celados.2)                                                                                                                               |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/listbox.md`                                                                                                                        |
| Twin             | Select (the same rows, outside a popup)                                                                                                                                        |
| Styled file      | `src/components/listbox.tsx`                                                                                                                                                   |
| Style file       | `src/styles/listbox.stylex.ts`, `src/stylex/listbox.ts` (`@celados/glaze/stylex/listbox`)                                                                                      |
| Seam             | `src/primitives/listbox.ts`                                                                                                                                                    |
| Tests            | `tests/storybook/listbox.spec.ts`, `tests/conformance/listbox.contract.ts`, `tests/ssr/hydration/components/listbox.spec.ts`, `tests/storybook/pending-values/listbox.spec.ts` |
| Server rendering | exempt from `test:ssr` (the hydration fixture covers server HTML)                                                                                                              |

## Shape

```tsx
<Listbox
	aria-label="Topics"
	multiple
	items={topics}
	maxHeight={200}
	onValueChange={setValue}
/>
```

## Scenarios

Inherited from [inheritance](../inheritance.md); old story names are
not carried over, every state has a story in `stories/fluid/listbox.stories.tsx`.

| Scenario                                                    | On UI SDK                                                  | Test                                    |
| ----------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------- |
| Hover on a disabled row lights nothing                      | gated hover; disabled rows unlit                           | story Default (visual)                  |
| Name, options, selection, the checked fill                  | UI SDK                                                     | spec: semantics…                        |
| Pointer picks the row                                       | UI SDK                                                     | spec: pointer…                          |
| One tab stop, arrows move highlight and ring, Enter selects | UI SDK                                                     | spec: keyboard…, contract               |
| Multiple toggles and merges contiguous fills                | `:has()` neighbour radii                                   | spec: multiple…                         |
| Groups named by headings                                    | UI SDK                                                     | spec: groups…                           |
| Disabled rows and a disabled list                           | UI SDK                                                     | spec: pointer…, disabled and read-only… |
| A visible label names the list                              | Field label                                                | spec: a Field label…                    |
| Unmount releases overlays                                   | no overlays; leak check                                    | spec: leak (production build)           |
| onHighlightChange; loopFocus                                | dropped: mechanism (Ark highlight API); UI SDK focus moves | contract                                |

## Gaps

- Horizontal lists select on focus in UI SDK's default activation (observed in the story); left
  as UI SDK's behavior.
