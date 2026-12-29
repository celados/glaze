> Filed upstream: https://github.com/vercel-labs/ui/issues/524 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: the server's root has `aria-labelledby` naming its label (tests/ssr/hydration/components/progress.spec.ts asserts it).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Progress and Meter on the server: the root has no `aria-labelledby`, so the server HTML is unnamed

### What happens

The Progress docs say "Name the component with `ProgressLabel` or `aria-label`", and on the client
the root carries `aria-labelledby` pointing at the label. Rendered on the server, the label is in
the HTML with its id, but the root (`role="progressbar"`) has no `aria-labelledby`. The client
adds it at hydration, so until the bundle runs (and for any reader of the server HTML) the
progress bar has no accessible name. Meter does the same.

The root renders before the label, so on the server's single pass the label has not registered
when the root's attributes are written (the same render-order effect the Server Rendering page
notes for ids).

### Minimal reproduction

`@ui-sdk/solid/progress` and `@ui-sdk/solid/meter` on the server (Solid 2 `renderToString`):

```tsx
import { renderToString } from '@solidjs/web'
import { Meter, MeterLabel } from '@ui-sdk/solid/meter'
import {
	Progress,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
} from '@ui-sdk/solid/progress'

renderToString(() => (
	<Progress value={40}>
		<ProgressLabel>Raw</ProgressLabel>
		<ProgressTrack>
			<ProgressIndicator />
		</ProgressTrack>
	</Progress>
))
renderToString(() => (
	<Meter value={40}>
		<MeterLabel>Raw</MeterLabel>
	</Meter>
))
```

```html
<div
	data-slot="progress"
	role="progressbar"
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow="40"
	aria-valuetext="40%"
	data-progressing
	style="--progress-value:40%"
>
	<span data-slot="progress-label" id="ui-sdk-0-label" data-progressing
		>Raw</span
	>
	<div data-slot="progress-track" data-progressing>
		<div
			data-slot="progress-indicator"
			data-progressing
			style="inset-inline-start:0;width:40%"
		></div>
	</div>
</div>
<div
	data-slot="meter"
	role="meter"
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow="40"
	aria-valuetext="40%"
	style="--meter-value:40%"
>
	<span data-slot="meter-label" id="ui-sdk-0-label">Raw</span>
</div>
```

After `hydrate`, the same root carries `aria-labelledby="ui-sdk-0-label"`, with no hydration
warning.

### Versions

- `@ui-sdk/core` 0.1.0-beta.1, `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21

### Expected behavior

The server HTML of a progress bar or meter with a label part names the root by it, as the client
does. The label's id already shares the root's prefix in the server output above
(`ui-sdk-0-label`), so the root could point at it whenever a label part will render, not only once
it has registered.
