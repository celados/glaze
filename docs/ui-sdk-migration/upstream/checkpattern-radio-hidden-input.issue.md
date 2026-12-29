> Filed upstream: https://github.com/vercel-labs/ui/issues/514 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: RadioGroup and SegmentedControl pass `checkPattern('radio-group')` plainly; Rating keeps one `known` entry for the documented stop at the ends (no `loop`).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: `checkPattern('radio-group')` counts a `RadioGroup`'s hidden native radios as radios of the group

### What happens

`checkPattern(group, "radio-group")` from `@ui-sdk/core/testing`, run on a `RadioGroup` that
behaves as documented (one tab stop, arrow keys that move to the next radio and check it),
fails on elements the app never wrote: the hidden native radios (`data-slot="radio-input"`)
that UI SDK renders beside each `Radio` for forms. Those inputs are `aria-hidden="true"`,
`tabindex="-1"`, visually hidden and outside the accessibility tree, but the checker treats
them as radios: it expects ArrowDown to land on the input after the focused radio, and it
counts a checked radio twice (the button and its checked input).

### Minimal reproduction

Solid, `@ui-sdk/solid` parts only, no styles:

```tsx
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'

export const Example = () => (
	<RadioGroup aria-label="Speed" name="speed" defaultValue="standard">
		<label>
			<Radio value="standard" />
			Standard
		</label>
		<label>
			<Radio value="express" />
			Express
		</label>
	</RadioGroup>
)
```

```js
import { checkPattern } from '@ui-sdk/core/testing'

await checkPattern(
	document.querySelector('[data-slot="radio-group"]'),
	'radio-group',
)
```

Output (the call throws; the same in two runs):

```text
checkPattern found 6 problems with the radio-group pattern:
- div[role=radiogroup]: has 2 checked radios; one is checked at most (APG radio group).
- button[role=radio]: ArrowDown should move focus to the next radio, input, but focus went to button[role=radio] (APG radio group).
- button[role=radio]: ArrowRight should move focus to the next radio, input, but focus went to button[role=radio] (APG radio group).
- button[role=radio]: ArrowUp should move focus to the previous radio, wrapping around, input, but focus went to button[role=radio] (APG radio group).
- button[role=radio]: ArrowLeft should move focus to the previous radio, input, but focus went to button[role=radio] (APG radio group).
- button[role=radio]: ArrowUp should move focus to the previous radio, input, but focus went to button[role=radio] (APG radio group).
```

Without `name` and `defaultValue` (nothing checked, so the inputs are not `checked`), the four
arrow problems remain and the "2 checked radios" line goes. The rendered group:

```html
<div data-slot="radio-group" role="radiogroup" aria-label="Speed">
	<label>
		<button
			data-slot="radio"
			role="radio"
			type="button"
			aria-checked="true"
			tabindex="0"
			data-checked=""
		></button>
		<input
			data-slot="radio-input"
			type="radio"
			name="speed"
			value="standard"
			checked=""
			aria-hidden="true"
			tabindex="-1"
			style="position: absolute; width: 1px; height: 1px; …; opacity: 0; pointer-events: none;"
		/>
		Standard
	</label>
	<label>
		<button
			data-slot="radio"
			role="radio"
			type="button"
			aria-checked="false"
			tabindex="-1"
			data-unchecked=""
		></button>
		<input
			data-slot="radio-input"
			type="radio"
			name="speed"
			value="express"
			aria-hidden="true"
			tabindex="-1"
			style="…"
		/>
		Express
	</label>
</div>
```

The keys themselves behave as documented: ArrowDown from Standard focuses and checks Express.

### Versions

- `@ui-sdk/core` 0.1.0-beta.1 (`@ui-sdk/core/testing`), `@ui-sdk/solid` 0.1.0-beta.1, Solid
  2.0.0-rc.21
- Chrome for Testing 156, driven by Playwright 1.64.1

### Expected behavior

`checkPattern(…, "radio-group")` finds the group's radios by `role="radio"` among elements in
the accessibility tree (skipping `aria-hidden` elements and UI SDK's own form inputs), so a
`RadioGroup` that behaves as documented passes.
