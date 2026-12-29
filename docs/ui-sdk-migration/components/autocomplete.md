# Autocomplete on UI SDK

> List batch (2026-11-15, `next-batch/lists`): the look is `autocompleteStyle()` / `autocompleteStyleList()`;
> the component imports public layers only, and `stories/fluid/autocomplete-composed.tsx` builds it from
> the public layers ("Composed from the layers").

A text field whose value is the text; suggestions help fill it in. A separate component from Combobox because UI SDK gives it its own page and value model. Glaze adds the control frame (icon, clear, an optional trigger, error text) and the Select popup.

| Field            | Value                                                                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/autocomplete` (0.1.0-beta.2-celados.2)                                                                                                                                              |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/autocomplete.md`                                                                                                                                       |
| Twin             | Combobox (same frame and popup; a subset of its parts)                                                                                                                                             |
| Styled file      | `src/components/autocomplete.tsx`                                                                                                                                                                  |
| Style file       | `src/styles/autocomplete.stylex.ts`, `src/stylex/autocomplete.ts` (`@celados/glaze/stylex/autocomplete`)                                                                                           |
| Seam             | `src/primitives/autocomplete.ts`                                                                                                                                                                   |
| Tests            | `tests/storybook/autocomplete.spec.ts`, `tests/conformance/autocomplete.contract.ts`, `tests/ssr/hydration/components/autocomplete.spec.ts`, `tests/storybook/pending-values/autocomplete.spec.ts` |
| Server rendering | exempt from `test:ssr` (the hydration fixture covers server HTML)                                                                                                                                  |

## Shape

```tsx
<Autocomplete items={fruits} inlineComplete onValueChange={setText}>
	<AutocompleteInput
		aria-label="Fruit"
		icon={IconSearch}
		clearable
		triggerLabel="Show fruits"
	/>
	<AutocompleteContent emptyText="No fruits found." />
</Autocomplete>
```

- FF's Autocomplete design (craft.md#autocomplete at 80c6f1f): one fluid fill follows the pointer
  and the highlighted row (`attachFluidHover` on the list, `follow: 'data-highlighted'`); the
  matched text is semibold (`font.semibold`); the highlighted row shows ↵ and, while the list is
  open with nothing highlighted, a muted ↓ at the field's end points into it. With the root's
  `status="loading"` the input is `aria-busy` and, after a 150ms beat, a spinner takes the
  leading glyph's place (or trails the input without one).
- Left to UI SDK: free-text semantics, inline completion (selection-based: End or ArrowRight
  accepts, not FF's ghost text and Tab), filtering (a boolean filter, no prefix-first ranking;
  `filter="startsWith"` where an app wants it), empty and async behavior.

## Scenarios

Inherited from [inheritance](../inheritance.md); old story names are
not carried over, every state has a story in `stories/fluid/autocomplete.stories.tsx`.

| Scenario                                                     | On UI SDK                          | Test                         |
| ------------------------------------------------------------ | ---------------------------------- | ---------------------------- |
| Free text is the value; suggestions filter and fill          | UI SDK                             | spec: any text is the value… |
| Inline completion                                            | `inlineComplete`                   | spec: inline completion…     |
| Groups, clear, submit on choose                              | `submitOnSelect`, `onSubmit`       | spec: search…                |
| Controlled value, trigger, error                             | `triggerLabel` renders the trigger | spec: controlled…            |
| Disabled                                                     | UI SDK                             | spec: disabled…              |
| FF: one fill under the highlight and pointer; semibold match | `attachFluidHover`                 | spec: one fill glides…       |
| FF: ↓ into the open list, ↵ on the highlighted row           | `stylex/autocomplete` key hints    | spec: a ↓ points…            |
| FF: loading after a beat, `aria-busy`                        | root `status`                      | spec: loading…               |

## Gaps

- No inheritance section of its own: the old Combobox covered free text; the scenarios above are
  UI SDK's.
- Composed rows filter only without `items` on the root (the docs' composed pattern gives each
  row its `label`); the composed story follows that.
- The list is named by the input's text, as Combobox's ([#572](https://github.com/vercel-labs/ui/issues/572)).
