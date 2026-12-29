> Filed upstream: https://github.com/vercel-labs/ui/issues/523 (2026-11-14).
> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): fixed upstream in 0.1.0-beta.12 (ab55044, the root waits under the app's `Loading`); the repack's `rootScope` patch is dropped in 0.1.0-beta.13-celados.1, and `pending-values` on the production build stays green on raw UI SDK.
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Still open at 0.1.0-beta.7; the repack patch (`rootScope`) is carried to `@celados/ui-sdk-solid` 0.1.0-beta.7-celados.1 and its pending-input assertion passes.
> Patched in the repack Glaze installs: `@celados/ui-sdk-solid` 0.1.0-beta.2-celados.1 (every root
> renders in `rootScope`, a memo of its own; `celados/ui-sdk` PATCHES.md). The source fix is posted
> on the issue (https://github.com/vercel-labs/ui/issues/523#issuecomment-6881969733, 2026-11-15):
> the repository takes pull requests from collaborators only.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: A root with a pending controlled input rebuilds the component that renders it (Solid)

### What happens

When a controlled input of a root (`open`, `checked`, …) is an async source that has not
produced yet, the root never renders. The component that renders the root is torn down and
rebuilt when the value arrives, so it subscribes to a new source, which is pending again.

`usePrimitive` reads the options in the component body:

```js
const instance = untrack(() => primitive(snapshot({ ...options(), id })))
```

(`@ui-sdk/solid/dist/solid/use-primitive.jsx`, `usePrimitive`.) Reading a pending value there
suspends the owner the app's component runs in, not a scope that belongs to the root.

### Reproduction

`@ui-sdk/solid@0.1.0-beta.1`, `solid-js` / `@solidjs/web` `2.0.0-rc.21`. Same result on a
development server and in a production build.

```tsx
import { Switch, SwitchThumb } from '@ui-sdk/solid/switch'
import { createMemo, createSignal, Loading, Show } from 'solid-js'

let emit: (value: boolean) => void
let sources = 0

function Editor() {
	// One subscription that produces when `emit` is called.
	const checked = createMemo(() => {
		sources++
		return {
			[Symbol.asyncIterator]: () => ({
				next: () =>
					new Promise<IteratorResult<boolean>>((resolve) => {
						emit = (value) => resolve({ done: false, value })
					}),
				return: () => Promise.resolve({ done: true, value: undefined }),
			}),
		} as unknown as boolean
	})
	return (
		<Switch checked={checked()} aria-label="Notifications">
			<SwitchThumb />
		</Switch>
	)
}

function App() {
	return (
		<>
			<button onClick={() => emit(true)}>Resolve</button>
			<Loading fallback={<p>Waiting</p>}>
				<Editor />
			</Loading>
		</>
	)
}
```

Press "Resolve". Expected: the switch appears, checked, and `sources` is 1. Actual: the page
still shows "Waiting" and `sources` is 2: `Editor` was rebuilt and its new source is pending.
The same happens with `<Popover open={open()}>`.

A root placed below a tracked scope of its own (for example inside a `<Show>`) does not show
the problem, because that scope takes the suspension.

### Expected

A pending controlled input suspends at the root, so the app's `Loading` shows its fallback
and the root renders once the value arrives, with one subscription.

### Suggested fix

Read the options in a scope the root owns (a memo the root's output depends on) before
creating the instance, instead of in the component body.
