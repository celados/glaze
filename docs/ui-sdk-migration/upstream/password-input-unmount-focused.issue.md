> Filed upstream: https://github.com/vercel-labs/ui/issues/576 (2026-11-15).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7 (fixed).

Title: PasswordInput: unmounting it while the field has focus throws in focusout (selectionStart of undefined)

### What happens

When a `PasswordInput` leaves the page while its `PasswordInputControl` has focus (a sign-in form
replaced after submit, a route change, a `<Show>` turning false), the browser fires `focusout` on
the removed field and the password input's handler throws:

```
TypeError: Cannot read properties of undefined (reading 'selectionStart')
    at Object.blurred (@ui-sdk/core/dist/components/password-input/password-input.js:182)
    at focusout (@ui-sdk/core/dist/components/password-input/password-input.js:272)
```

Unmounting while the toggle (or nothing in the field) has focus does not throw. The page keeps
working; the error is uncaught.

### Minimal reproduction

```tsx
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '@ui-sdk/solid/password-input'
import { createSignal, Show } from 'solid-js'

export function Example() {
	const [shown, setShown] = createSignal(true)
	return (
		<>
			<button type="button" onClick={() => setShown(false)}>
				Remove
			</button>
			<Show when={shown()}>
				<PasswordInput defaultValue="secret">
					<PasswordInputControl aria-label="Password" />
					<PasswordInputToggle aria-label="Show password">
						Show
					</PasswordInputToggle>
				</PasswordInput>
			</Show>
		</>
	)
}
```

Focus the password field, then remove the input without moving focus first (in a test,
`dispatchEvent('click')` on Remove, or any code path that unmounts on a key press in the field).
The error above is thrown.

### Versions

- `@ui-sdk/core` / `@ui-sdk/solid` 0.1.0-beta.2, Solid 2.0.0-rc.21
- Chrome for Testing, driven by Playwright

### Expected behavior

The blur handler tolerates an input that is already gone (no caret or selection to keep), so
unmounting a focused password input is silent.
