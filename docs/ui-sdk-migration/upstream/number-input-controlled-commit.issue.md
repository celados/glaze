> Already reported upstream by someone else: https://github.com/vercel-labs/ui/issues/479; not filed again.
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7 (fixed).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: A controlled NumberInput commits the value from before the clamp (Solid)

### What happens

With `value` / `onValueChange` (controlled), typing a number past `max` and pressing Enter
calls `onValueChange` with the clamped value and then `onValueCommit` with the value that was
typed before the clamp. An uncontrolled field commits the clamped value.

### Reproduction

`@ui-sdk/solid@0.1.0-beta.1`, `solid-js` / `@solidjs/web` `2.0.0-rc.21`, development and
production builds.

```tsx
import {
	NumberInput,
	NumberInputControl,
	NumberInputGroup,
} from '@ui-sdk/solid/number-input'
import { createSignal } from 'solid-js'

function Example() {
	const [value, setValue] = createSignal<number | null>(24)
	return (
		<NumberInput
			min={0}
			max={200}
			value={value()}
			onValueChange={(next, d) => {
				setValue(next)
				console.log('change', next, d.reason)
			}}
			onValueCommit={(next, d) => console.log('commit', next, d.reason)}
		>
			<NumberInputGroup>
				<NumberInputControl aria-label="Raw" />
			</NumberInputGroup>
		</NumberInput>
	)
}
```

Select the text, type `320`, press Enter:

```
change 3 input-change
change 32 input-change
change 200 input-commit
commit 32 input-commit      ← expected 200
```

Without `value` (uncontrolled) the last line is `commit 200 input-commit`.

### Likely cause

The commit reads the controlled `value` right after calling `onValueChange`; Solid 2 applies
the app's signal write after the current update, so the read still sees the typed value.

### Expected

`onValueCommit` reports the value the field settles on (200), as it does uncontrolled.
