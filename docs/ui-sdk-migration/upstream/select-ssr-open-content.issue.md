> Filed upstream: https://github.com/vercel-labs/ui/issues/529 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: no `SERVER_WRITE`, and an open-by-default Select's list is claimed at hydration (tests/ssr/hydration/components/select.tsx renders one).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Select on the server: `SelectContent` writes a signal, and a list open by default is not claimed at hydration (Solid)

### What happens

Two things, both with `@ui-sdk/solid/select` rendered on the server with Solid's hydratable
compile and hydrated in the browser:

1. Every `SelectContent`, open or closed, logs Solid's `SERVER_WRITE` diagnostic during the
   server render ("Writing a signal on the server is deprecated and will become an error"),
   pointing at the `<SelectContent>` element. Nothing else in the tree writes.
2. With `defaultOpen`, the server HTML contains the open listbox and its options, but hydration
   does not claim them: the server's `[data-slot="select-content"]` and its
   `[data-slot="select-item"]` nodes are disconnected after `hydrate()` and replaced by new
   ones. The trigger, value and form input are claimed. A closed Select is claimed whole.

Popover with `defaultOpen` is claimed whole in the same harness, so the harness can claim an
open UI SDK popup.

### Minimal reproduction

`@ui-sdk/solid@0.1.0-beta.1`, `@ui-sdk/core@0.1.0-beta.1`, `solid-js` / `@solidjs/web`
`2.0.0-rc.21`, Vite with `vite-plugin-solid` (`ssr: true`, hydratable), Chrome for Testing
driven by Playwright 1.64.1. UI SDK parts only, no styles:

```tsx
import {
	Select,
	SelectContent,
	SelectTrigger,
	SelectValue,
} from '@ui-sdk/solid/select'

const items = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
]

export const App = () => (
	<>
		<Select items={items} defaultValue="banana">
			<SelectTrigger aria-label="Closed">
				<SelectValue />
			</SelectTrigger>
			<SelectContent />
		</Select>
		<Select items={items} defaultValue="cherry" defaultOpen>
			<SelectTrigger aria-label="Open">
				<SelectValue />
			</SelectTrigger>
			<SelectContent />
		</Select>
	</>
)
```

Server: `renderToString(() => <App />)` into the page. Client, before hydrating:

```js
const original = [...document.querySelectorAll('[data-slot^="select"]')]
hydrate(() => <App />, document.getElementById('app'))
original
	.filter((node) => !node.isConnected)
	.map((node) => node.outerHTML.slice(0, 80))
```

Output (the same in two runs):

```text
[SERVER_WRITE] Writing a signal on the server is deprecated and will become an error. …
  in <App> › <Select> › … › <SelectContent>

<div data-slot="select-content" role="listbox" id="…-content" tabindex="-1" data-open="" …
<div data-slot="select-item" role="option" id="…-option-apple" tabindex="-1" aria-selected="false">Apple</div>
<div data-slot="select-item" role="option" id="…-option-banana" tabindex="-1" aria-selected="false">Banana</div>
<div data-slot="select-item" role="option" id="…-option-cherry" tabindex="-1" aria-selected="true" data-selected="">Cherry</div>
```

With only the closed Select in the tree, the diagnostic still appears and no node is lost.

### Expected behavior

The server render writes no signal, and hydration claims an open list's nodes as it claims a
closed Select and an open Popover.
