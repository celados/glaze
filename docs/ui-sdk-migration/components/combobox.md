# Combobox on UI SDK

> List batch (2026-11-15, `next-batch/lists`): the look is `comboboxStyle()` / `comboboxStyleList()`;
> the component imports public layers only, and `stories/fluid/combobox-composed.tsx` builds it from
> the public layers ("Composed from the layers").

A text field that filters a list and chooses a value from it. UI SDK owns the input, filtering and match segments, the highlight (`aria-activedescendant`), chips, create, the form input and the controller; Glaze adds the control frame (icon, clear, chevron, error text), chips as tags, and the Select popup with its rows.

| Field            | Value                                                                                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/combobox` (0.1.0-beta.2-celados.2)                                                                                                                                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/combobox.md`                                                                                                                           |
| Twin             | Select (rows, popup, ScrollArea body, items at the root)                                                                                                                           |
| Styled file      | `src/components/combobox.tsx`                                                                                                                                                      |
| Style file       | `src/styles/combobox.stylex.ts`, `src/stylex/combobox.ts` (`@celados/glaze/stylex/combobox`)                                                                                       |
| Seam             | `src/primitives/combobox.ts`                                                                                                                                                       |
| Tests            | `tests/storybook/combobox.spec.ts`, `tests/conformance/combobox.contract.ts`, `tests/ssr/hydration/components/combobox.spec.ts`, `tests/storybook/pending-values/combobox.spec.ts` |
| Server rendering | exempt from `test:ssr` (the hydration fixture covers server HTML)                                                                                                                  |

## Shape

```tsx
<Combobox items={frameworks} multiple defaultValue={['next']}>
	<ComboboxInput
		aria-label="Frameworks"
		icon={IconSearch}
		clearable
		error={message}
	/>
	<ComboboxContent emptyText="No frameworks found.">
		{/* omitted: Glaze rows from `items`; or ComboboxItem / ComboboxGroup / ComboboxCreate */}
	</ComboboxContent>
</Combobox>
```

## Scenarios

Inherited from [inheritance](../inheritance.md); old story names are
not carried over, every state has a story in `stories/fluid/combobox.stories.tsx`.

| Scenario                                                                              | On UI SDK                                                                            | Test                                   |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------- |
| Scroll-fade mask on a scrollable list                                                 | ScrollArea body                                                                      | spec: a long list scrolls…             |
| Single: visible label, clears its selection                                           | `clearable`, Field label                                                             | spec: clearable…, in a Field…          |
| Open/input callbacks report details; `closeOnSelect={false}`                          | `onOpenChange`/`onValueChange` reasons; multiple stays open                          | spec: controlled…, multiple…           |
| Uncontrolled defaults changing keep the user pick                                     | dropped: mechanism (UI SDK reads defaults once)                                      | none                                   |
| Controlled highlight survives the open; a list that starts open reports its first row | dropped: mechanism (Ark highlight API); UI SDK highlight via `aria-activedescendant` | contract                               |
| Popup keeps its height while nothing matches                                          | the empty line holds the body                                                        | spec: single (empty line), story Empty |
| Read-only never opens or changes                                                      | UI SDK `readOnly`                                                                    | spec: disabled and read-only…          |
| Keyboard model, filtering, loop and revert                                            | UI SDK                                                                               | spec: single…, contract                |
| Pointer pick, chevron toggle, outside press, clear                                    | UI SDK                                                                               | spec: single: the chevron…, clearable… |
| Create row; hidden selected items                                                     | `ComboboxCreate`; hiding picked rows dropped: not a UI SDK option                    | spec: create…                          |
| Multiple: chips, Backspace into chips, merged selection                               | chips from `ComboboxValue`                                                           | spec: multiple…                        |
| Releases its work on unmount                                                          | —                                                                                    | spec: leak (production build)          |
| Form submit and reset                                                                 | UI SDK form input                                                                    | spec: form…                            |

## Gaps

- **The list is named by the input's text** (`aria-labelledby` → input, accname uses its value):
  minor, focus stays in the input. [#572](https://github.com/vercel-labs/ui/issues/572), backlog.
- **`checkPattern` #513 did not fire** through the `combobox` pattern, closed or open, so the
  contract has no `known` entry for it.
- **A query only filters once typed**: a `defaultQuery` or controlled `query` opens on every item
  (UI SDK's documented open), so the Empty story uses an empty `items` list.
- "No results." shows beside the create row while the query matches nothing (accepted).
- `ComboboxInput` has no `size` own prop: `<input>` has a native `size` attribute; the root's
  `size` sets the density.
- Autocomplete is a separate component ([autocomplete](autocomplete.md)): its value is the text.
