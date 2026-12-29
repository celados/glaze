> Filed upstream: https://github.com/vercel-labs/ui/issues/519 (2026-11-14).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: `FieldError` leaves at once: no `data-ending-style`, no `keepMounted`, so an error cannot animate out

### What happens

A shown `FieldError` is removed from the DOM in the same task as the change that hides it
(the value becomes valid, `invalid` goes back to `undefined`, `match` turns false). It never
carries `data-ending-style`, and `FieldError` has no `keepMounted`, so neither the documented
CSS exit (a transition on `[data-ending-style]`) nor an animation library can run an exit: the
error and the room it took vanish in one frame, and everything under the field jumps up.

Popups and `Collapsible` already exit through `data-ending-style`; an error message under a
field is the same kind of presence.

### Minimal reproduction

`@ui-sdk/solid` and `@ui-sdk/core` 0.1.0-beta.1, Solid `2.0.0-rc.21`, Chrome for Testing:

```tsx
import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '@ui-sdk/solid/field'
import { createSignal } from 'solid-js'

function Example() {
	const [taken, setTaken] = createSignal(true)
	return (
		<>
			<button onClick={() => setTaken((value) => !value)}>Toggle</button>
			<Field invalid={taken() ? true : undefined}>
				<FieldLabel>Handle</FieldLabel>
				<FieldControl />
				<FieldError class="error" match={taken()}>
					That handle is taken.
				</FieldError>
			</Field>
		</>
	)
}
```

```css
.error {
	transition:
		opacity 200ms,
		height 200ms;
	interpolate-size: allow-keywords;
	overflow: hidden;
}
.error[data-ending-style] {
	opacity: 0;
	height: 0;
}
```

Press Toggle while the error shows, and watch the error with a `MutationObserver` and
`requestAnimationFrame`:

| Time after the click | Observed                                                          |
| -------------------- | ----------------------------------------------------------------- |
| 2.4 ms (same task)   | `data-invalid` and `aria-invalid` removed, the error node removed |
| frames 0–4           | the node is disconnected; `data-ending-style` was never set on it |

### Expected

The error exits like other presence in the library: it stays mounted with
`data-ending-style` while its exit transitions or animations run (the same
`getAnimations()` wait popups use), then unmounts; `aria-describedby` can drop it at once.
Alternatively, `keepMounted` on `FieldError`, with the hidden state in an attribute
(`hidden` / `data-hidden`), so an app can animate the exit itself.

Happy to open a PR.
