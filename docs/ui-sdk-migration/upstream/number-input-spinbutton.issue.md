> Already reported upstream by someone else: https://github.com/vercel-labs/ui/issues/494; not filed again.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: NumberInput's control is a plain textbox: screen readers hear no spin button, value or range

### What happens

The docs say Number Input "follows the keyboard model of the WAI-ARIA spinbutton pattern on a
native text input". The keys work, but `NumberInputControl` renders
`<input type="text" inputmode="numeric">` with no role and no value attributes, so the
accessibility tree has a `textbox`: no `spinbutton` role, no `aria-valuenow`,
`aria-valuemin`, `aria-valuemax`, and no `aria-valuetext` for a formatted value. A screen
reader announces "edit text, $1,250" and never the range or that the arrow keys step.

### Reproduction

`@ui-sdk/solid@0.1.0-beta.1`, `@ui-sdk/core@0.1.0-beta.1`, Chrome 14x.

```tsx
import {
	NumberInput,
	NumberInputControl,
	NumberInputGroup,
} from '@ui-sdk/solid/number-input'

;<NumberInput
	defaultValue={1250}
	min={0}
	max={5000}
	format={{ style: 'currency', currency: 'USD' }}
>
	<NumberInputGroup>
		<NumberInputControl aria-label="Budget" />
	</NumberInputGroup>
</NumberInput>
```

Playwright's accessibility snapshot: `textbox "Budget": $1,250`. `getByRole('spinbutton')`
finds nothing.

### Expected

As the APG spinbutton pattern (and most number-field implementations on a text input):
`role="spinbutton"`, `aria-valuenow` (the number, absent when empty), `aria-valuemin` /
`aria-valuemax` when set, and `aria-valuetext` with the formatted text when a `format` makes it
differ from the number.

### Workaround

`render(props, state)` on `NumberInputControl` adds them from `state.value`.
