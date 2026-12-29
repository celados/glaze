> Filed upstream: https://github.com/vercel-labs/ui/issues/517 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: the server's open trigger has `aria-controls` (tests/ssr/hydration/components/collapsible.spec.ts asserts it).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Collapsible open by default: the server HTML has the panel but no `aria-controls` on the trigger

### What happens

The Collapsible docs say the trigger "points to the panel with `aria-controls` while it's mounted".
Rendered on the server with `defaultOpen`, the panel is in the HTML with its id, but the trigger
has no `aria-controls`. The client adds it at hydration, so until the bundle runs (and in any
crawler or reader of the server HTML) the open trigger controls nothing.

The trigger renders before the panel, so on the server's single pass the panel has not
registered when the trigger's attributes are written (the same render-order effect the Server
Rendering page notes for ids).

### Minimal reproduction

`@ui-sdk/solid/collapsible` on the server (Solid 2 `renderToString`):

```tsx
import { renderToString } from '@solidjs/web'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'

renderToString(() => (
	<Collapsible defaultOpen>
		<CollapsibleTrigger>Order details</CollapsibleTrigger>
		<CollapsiblePanel>2 × Linen shirt</CollapsiblePanel>
	</Collapsible>
))
```

```html
<div data-slot="collapsible" data-open>
	<button
		data-slot="collapsible-trigger"
		id="ui-sdk-0-trigger"
		type="button"
		aria-expanded="true"
		data-open
	>
		Order details
	</button>
	<div data-slot="collapsible-panel" id="ui-sdk-0-panel" data-open>
		2 × Linen shirt
	</div>
</div>
```

After `hydrate`, the same trigger carries `aria-controls="ui-sdk-0-panel"`, with no hydration
warning.

### Versions

- `@ui-sdk/core` 0.1.0-beta.1, `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21

### Expected behavior

The server HTML of an open collapsible points the trigger at its panel, as the client does. Both
ids already share the root's prefix in the server output above (`ui-sdk-0-trigger`,
`ui-sdk-0-panel`), so the trigger could name the panel whenever the panel will render, not only
once it has registered.
