> Filed upstream: https://github.com/vercel-labs/ui/issues/572 (2026-11-15).
> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): fixed in 0.1.0-beta.8 (22e84b7): a list with no label part is named the way its input is, not by the typed text.

Title: Combobox: the listbox is named by the input's text (aria-labelledby points at the input)

### What happens

A `Combobox`'s list is named by its input: the listbox carries `aria-labelledby` pointing at the
`ComboboxInput`. An `<input>` used as a label contributes its **value** (accname, embedded control),
so the listbox's accessible name is whatever is typed or chosen: "Astro" after a pick, "st" while
filtering, empty while the field is empty. The input's own `aria-label` (or `ComboboxLabel`) is not
what the list gets.

### Minimal reproduction

```tsx
import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from '@ui-sdk/solid/combobox'

export function Example() {
	return (
		<Combobox defaultValue="astro">
			<ComboboxInput aria-label="Framework" />
			<ComboboxContent>
				<ComboboxList>
					<ComboboxItem value="next" label="Next.js">
						Next.js
					</ComboboxItem>
					<ComboboxItem value="astro" label="Astro">
						Astro
					</ComboboxItem>
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	)
}
```

Open the list: Chrome's accessibility tree shows `listbox "Astro"`. Type `st`: `listbox "st"`.

### Versions

- `@ui-sdk/core` / `@ui-sdk/solid` 0.1.0-beta.2, Solid 2.0.0-rc.21
- Chrome for Testing, driven by Playwright

### Expected behavior

The list is named as the field is (its label or `aria-label`), not by the field's current text,
as the Select's list is named as its trigger. Low impact in practice, because focus stays in the
input and `aria-activedescendant` announces the options, which is why we file it as minor.
