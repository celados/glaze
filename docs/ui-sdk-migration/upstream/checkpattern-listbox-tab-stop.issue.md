> Filed upstream: https://github.com/vercel-labs/ui/issues/513 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: Select's open list passes `checkPattern('listbox')` plainly; the `known` entry is removed.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: `checkPattern('listbox')` asks a combobox's popup listbox for a Tab stop of its own

### What happens

`checkPattern(content, "listbox")` from `@ui-sdk/core/testing`, run on the open list of
`@ui-sdk/solid/select`, reports that the listbox has no tab stop. In a select-only combobox the
trigger is the widget's one Tab stop: the listbox is a popup the combobox owns (`aria-controls`),
reached with the arrow keys while it is open, and every option is `tabindex="-1"` by design. The
APG listbox rule "one option takes Tab, or the listbox itself with `aria-activedescendant`"
describes a standalone listbox, not the popup of a combobox, so the checker rejects every
unmodified Select.

(The same run also reports, under `"combobox"`, that real DOM focus moves to the options. That is
the Select's documented focus model, not something this issue asks to change.)

### Minimal reproduction

Solid, `@ui-sdk/solid` parts only, no styles:

```tsx
import {
	Select,
	SelectContent,
	SelectTrigger,
	SelectValue,
} from '@ui-sdk/solid/select'

const items = [
	{ value: 'a', label: 'Alpha' },
	{ value: 'b', label: 'Beta' },
]

export const Example = () => (
	<Select items={items} defaultValue="b">
		<SelectTrigger aria-label="Raw">
			<SelectValue />
		</SelectTrigger>
		<SelectContent />
	</Select>
)
```

```js
import { checkPattern } from '@ui-sdk/core/testing'

// After clicking the trigger:
await checkPattern(
	document.querySelector('[data-slot="select-content"]'),
	'listbox',
)
```

Output (the call throws; the same in two runs):

```text
checkPattern found 1 problem with the listbox pattern:
- div#ui-sdk-cl-0-content[role=listbox]: has no tab stop; one option takes Tab, or the listbox itself with aria-activedescendant (APG listbox).
```

### Versions

- `@ui-sdk/core` 0.1.0-beta.1 (`@ui-sdk/core/testing`), `@ui-sdk/solid` 0.1.0-beta.1, Solid
  2.0.0-rc.21
- Chrome for Testing, driven by Playwright 1.64.1

### Expected behavior

`checkPattern(…, "listbox")` does not require a Tab stop inside a listbox that a combobox owns
(an element with `role="combobox"` whose `aria-controls` names it): the combobox is the Tab
stop. A standalone listbox keeps the rule.
