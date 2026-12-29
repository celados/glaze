> Filed upstream: https://github.com/vercel-labs/ui/issues/530 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: UI SDK keeps the content `hidden` until the sheet code loads; the stand-in (`UPSTREAM-SHEET-PENDING`) is removed and Select's "while its code loads" test runs on UI SDK alone.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: `presentation="sheet"`: until the sheet code has loaded, the content shows in place, in the page's flow

### What happens

A popup that presents as a sheet loads its sheet code on demand (`presentation.js`:
`load = () => import("./sheet-presentation.js")`). While that import is in flight, `bind` sets
`el.hidden = true` on the content, but the content's own attributes (`popupContentAttrs`:
`hidden: state.mounted ? undefined : ""`) remove `hidden` again as the popup opens. So for the
whole load the content is shown with `data-open` and `data-presentation="sheet"` inside its
viewport, which is not yet a popover (no `popover` attribute, no inline `position: fixed`): the
list renders in the page's flow, at the trigger's width, and pushes the content after it down.
When the import resolves, the viewport becomes the fixed top-layer popover and the sheet slides
up.

The import is prefetched in idle time when `presentation="sheet"` (or `"auto"` with a coarse
pointer) is set at creation, so a warm page rarely shows it. It shows when the user opens the
popup before the prefetch has finished: a slow network, a cold cache, a dev server that serves
modules unbundled (Vite with the package excluded from `optimizeDeps` shows it on every first
open).

### Minimal reproduction

`@ui-sdk/solid/select`, no styles, with the sheet module held back for 400ms (Playwright
`page.route(/sheet-presentation/, …)`, Chrome for Testing):

```tsx
<p>Before</p>
<Select presentation="sheet">
	<SelectTrigger aria-label="Raw fruit">
		<SelectValue placeholder="Pick" />
	</SelectTrigger>
	<SelectContent>
		<SelectItem value="a">Apple</SelectItem>
		<SelectItem value="b">Banana</SelectItem>
	</SelectContent>
</Select>
<p>After</p>
```

Click the trigger, then read the page 100ms later and again after the module has arrived:

| Moment    | Content                                                         | Viewport (`select-viewport`)                       | `After` paragraph's top |
| --------- | --------------------------------------------------------------- | -------------------------------------------------- | ----------------------- |
| closed    | not rendered                                                    |                                                    | 48px                    |
| pending   | `data-open`, `data-presentation="sheet"`, not `hidden`, visible | no `popover`, no inline style (`position: static`) | 96px                    |
| presented | visible, full width                                             | `popover="manual"`, open, `position: fixed`        | 48px                    |

The same happens with Popover's `presentation="sheet"` (same `createPresentation`).

### Versions

`@ui-sdk/core` and `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21, Chrome for Testing.

### Expected

While the sheet code loads, the content stays hidden (as `bind` intends), takes no room in the
page, and shows once the viewport is presented; or the content's `hidden` attribute accounts for
the pending presentation.
