> Filed upstream: https://github.com/vercel-labs/ui/issues/512 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: the Checkbox contract checks the `CheckboxGroup` root itself and it passes.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: `checkPattern('checkbox')` on a `CheckboxGroup` reports the group's own hidden form input as unnamed

### What happens

`checkPattern(group, "checkbox")` from `@ui-sdk/core/testing`, run on a `CheckboxGroup` whose
checkboxes are all named, fails on an element the app never wrote: the group's form input
(`data-slot="checkbox-group-input"`), which UI SDK renders for the group's validity. That input
is `aria-hidden="true"`, `tabindex="-1"`, visually hidden and has no `name`; it is not part of
the accessibility tree, so it needs no accessible name. The same check on one of the group's
checkboxes passes.

### Minimal reproduction

Solid, `@ui-sdk/solid` parts only, no styles:

```tsx
import { Checkbox, CheckboxGroup } from '@ui-sdk/solid/checkbox'

export const Example = () => (
	<CheckboxGroup aria-label="Toppings" name="toppings" defaultValue={['a']}>
		<label>
			<Checkbox value="a" />
			Cheese
		</label>
		<label>
			<Checkbox value="b" />
			Olives
		</label>
	</CheckboxGroup>
)
```

```js
import { checkPattern } from '@ui-sdk/core/testing'

await checkPattern(
	document.querySelector('[data-slot="checkbox-group"]'),
	'checkbox',
)
```

Output (the call throws; the same in two runs):

```text
checkPattern found 1 problem with the checkbox pattern:
- input: has no accessible name; give it aria-label or aria-labelledby (APG checkbox).
```

The element it names:

```html
<input
	data-slot="checkbox-group-input"
	type="checkbox"
	checked
	aria-hidden="true"
	tabindex="-1"
	style="position: absolute; width: 1px; height: 1px; …; opacity: 0;
	pointer-events: none;"
/>
```

`checkPattern(document.querySelector('[role="checkbox"]'), "checkbox")` passes.

### Versions

- `@ui-sdk/core` 0.1.0-beta.1 (`@ui-sdk/core/testing`), `@ui-sdk/solid` 0.1.0-beta.1, Solid
  2.0.0-rc.21
- Chrome for Testing 156, driven by Playwright 1.64.1

### Expected behavior

`checkPattern(…, "checkbox")` skips elements outside the accessibility tree (`aria-hidden`,
or UI SDK's own form inputs), so a `CheckboxGroup` of named checkboxes passes.
