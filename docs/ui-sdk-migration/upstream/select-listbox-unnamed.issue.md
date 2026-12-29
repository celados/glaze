> Filed upstream: https://github.com/vercel-labs/ui/issues/527 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed upstream in 0.1.0-beta.7 (the open listbox is named from the trigger's accessible name: `aria-labelledby`, `aria-label`, its labels); the repack patch is dropped in `0.1.0-beta.7-celados.1`. Closed, the list is hidden and unnamed.
> Patched in the repack Glaze installs: `@celados/ui-sdk-core` 0.1.0-beta.2-celados.2 (content and
> list take the trigger's naming when they bind; `celados/ui-sdk` PATCHES.md).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Select's listbox has no accessible name unless a `SelectLabel` names the trigger

### What happens

`SelectContent` labels its listbox with `aria-labelledby` pointing at the trigger
(`@ui-sdk/core` `select-parts.js`, the content slot's attributes: `${id}-label` when a
`SelectLabel` is bound, else `${id}-trigger`, or the trigger's own `id` when one is given). The
accessible-name computation does not give the listbox the trigger's name that way: a combobox
reached through `aria-labelledby` is an embedded control (accname 1.2, step 2C), so its own
`aria-label` or label is not used, and Chrome computes an empty name. So the open listbox is unnamed for
every naming route your docs recommend except `SelectLabel`:

- the trigger named by `aria-label` (the docs: "If you don't need a visible label, give
  `SelectTrigger` an `aria-label` instead"),
- the trigger named by a `<label for>` outside the select,
- the trigger inside `@ui-sdk/solid/field`'s `Field`, named by its `FieldLabel`.

The APG listbox pattern requires a listbox to have an accessible name. Passing `aria-label` on
`SelectContent` does not help on its own either: the content keeps its `aria-labelledby`, which
wins over `aria-label` (accname step 2B before 2D), unless `aria-labelledby` is passed too.

### Minimal reproduction

Solid, `@ui-sdk/solid` parts only, no styles:

```tsx
import { Field, FieldLabel } from '@ui-sdk/solid/field'
import {
	Select,
	SelectContent,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from '@ui-sdk/solid/select'

const items = [
	{ value: 'a', label: 'Alpha' },
	{ value: 'b', label: 'Beta' },
]

export const AriaLabel = () => (
	<Select items={items} defaultValue="b">
		<SelectTrigger aria-label="Letter">
			<SelectValue />
		</SelectTrigger>
		<SelectContent />
	</Select>
)

export const LabelFor = () => (
	<div>
		<label for="letter">Letter</label>
		<Select items={items} defaultValue="b">
			<SelectTrigger id="letter">
				<SelectValue />
			</SelectTrigger>
			<SelectContent />
		</Select>
	</div>
)

export const InField = () => (
	<Field>
		<FieldLabel>Letter</FieldLabel>
		<Select items={items} defaultValue="b">
			<SelectTrigger>
				<SelectValue />
			</SelectTrigger>
			<SelectContent />
		</Select>
	</Field>
)

export const WithSelectLabel = () => (
	<Select items={items} defaultValue="b">
		<SelectLabel>Letter</SelectLabel>
		<SelectTrigger>
			<SelectValue />
		</SelectTrigger>
		<SelectContent />
	</Select>
)
```

Click each trigger, then take Playwright's `ariaSnapshot()` of the page (the same in two runs):

```text
AriaLabel        - combobox "Letter" [expanded]: Beta
                 - listbox:                          aria-labelledby="ui-sdk-cl-0-trigger"
LabelFor         - combobox "Letter" [expanded]: Beta
                 - listbox:                          aria-labelledby="letter"
InField          - combobox "Letter" [expanded]: Beta
                 - listbox:                          aria-labelledby="ui-sdk-cl-0-control"
WithSelectLabel  - combobox "Letter" [expanded]: Beta
                 - listbox "Letter":                 aria-labelledby="ui-sdk-cl-0-label"
```

(Options omitted; each list shows `option "Alpha"` and `option "Beta" [selected]`.)

### Versions

- `@ui-sdk/core` 0.1.0-beta.1, `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21
- Chrome for Testing 156.0.8078.4, driven by Playwright 1.64.1

### Expected behavior

The listbox has the trigger's name on every route, as it does with `SelectLabel`: when the
trigger is named by `aria-label`, the content carries that label (and no `aria-labelledby` that
overrides it); when it is named by a label element or `aria-labelledby` (a `<label for>`, a
`FieldLabel`), the content's `aria-labelledby` references the same element(s).
