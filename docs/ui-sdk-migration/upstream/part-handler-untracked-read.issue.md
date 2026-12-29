# Solid: a part's event handler reads props untracked (`STRICT_READ_UNTRACKED` when focus moves during a render)

> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7 (fixed).

Filed: https://github.com/vercel-labs/ui/issues/689 (2026-11-16)

## What happens

In a development build with Solid 2, when focus leaves a `TooltipTrigger`
synchronously while another component's body runs (a component that focuses an
element as it mounts), the trigger's `focusout` handler logs
`STRICT_READ_UNTRACKED` for each signal-backed prop it reads:

```
[STRICT_READ_UNTRACKED] Reactive value "onFocusOut" read directly in <FocusesWhileRendering> will not update. …
  in … › <App> › <Show> › <FocusesWhileRendering>
[STRICT_READ_UNTRACKED] Reactive value "payload" read directly in <FocusesWhileRendering> will not update. …
```

The reads are in the part's event wrapper (`use-primitive.jsx`, the handler
built for each event type): `callHandler(user[prop], event)` reads the app's
handler prop, and `instance.part(name, props())` reads the part's props
(`payload`). An event handler is not a tracking scope, but a `focusout` that
fires inside a component body runs inside that body's strict-read check, so
Solid reports the reads against the unrelated component. Behaviour is right; the
console gets one warning per reactive prop. Plain Solid with a native
`onFocusOut` on a `<button>` does not warn: the handler is bound once and reads
nothing.

## Reproduction

```tsx
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/solid/tooltip'
import { createSignal, Show } from 'solid-js'

function FocusesWhileRendering() {
	document.getElementById('target')?.focus()
	return <span>moved</span>
}

export function App() {
	const [moving, setMoving] = createSignal(false)
	const [payload] = createSignal('payload')
	const [onFocusOut] = createSignal(() => {})
	return (
		<>
			<input aria-label="Target" id="target" />
			<Tooltip>
				<TooltipTrigger
					payload={payload()}
					onFocusOut={onFocusOut()}
					onClick={() => setMoving(true)}
				>
					Move
				</TooltipTrigger>
				<TooltipContent>Moves focus while a component renders</TooltipContent>
			</Tooltip>
			<Show when={moving()}>
				<FocusesWhileRendering />
			</Show>
		</>
	)
}
```

Run it in a Vite dev server, Tab to "Move", press Enter, and open the console.
The same happens when the trigger is removed or blurred by an update that
mounts such a component.

## Expected

No warning: read the props inside the handler with `untrack` (the handler is
not meant to track), so a handler that happens to run during a render is not
attributed to it.

## Versions

`@ui-sdk/solid` 0.1.0-beta.2, `solid-js` / `@solidjs/web` 2.0.0-rc.21 (also
seen on rc.22), Chrome for Testing via Playwright 1.64.1.
