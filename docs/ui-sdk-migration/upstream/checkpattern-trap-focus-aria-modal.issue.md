> Filed upstream: https://github.com/vercel-labs/ui/issues/516 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: Popover with `modal="trap-focus"` passes `checkPattern('dialog')`; the `known` entry is removed.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: `checkPattern(root, "dialog")` requires `aria-modal="true"` on a dialog that only traps focus

### What happens

`checkPattern` from `@ui-sdk/core/testing` treats a dialog as modal when Tab stays inside it,
even if the rest of the page is not inert, and then demands `aria-modal="true"`. A popover with
`modal="trap-focus"`, which the Popover docs describe as "traps focus but leaves the page
scrollable and clickable", therefore cannot pass the `dialog` check, and neither can a plain
dialog with a focus trap. Adding `aria-modal="true"` to make it pass would tell screen readers the
page behind is inert when it is not.

The checker's rule (`dist/testing/pattern-popups.js`, around line 248) is
`modal = trapped || pageInert || popup.getAttribute("aria-modal") === "true"`, and a modal popup
without `aria-modal="true"` is reported. A trap alone makes it modal.

### Minimal reproduction

Plain HTML, no framework: a dialog that wraps Tab inside it and leaves the page usable.

```html
<button type="button" aria-expanded="false" aria-controls="panel">
	Add comment
</button>
<div id="panel" role="dialog" aria-labelledby="title" hidden>
	<h2 id="title">Add a comment</h2>
	<input aria-label="Comment" value="Looks good." />
	<button type="button">Post</button>
</div>
<p>The page behind stays usable: <a href="#more">a link</a></p>
<script>
	// A focus trap only: Tab and Shift+Tab wrap inside the dialog; nothing
	// makes the rest of the page inert, so it is not aria-modal.
	const trigger = document.querySelector('[aria-controls="panel"]')
	const panel = document.getElementById('panel')
	const items = () => [...panel.querySelectorAll('input, button')]
	trigger.addEventListener('click', () => {
		panel.hidden = false
		trigger.setAttribute('aria-expanded', 'true')
		items()[0].focus()
	})
	panel.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			panel.hidden = true
			trigger.setAttribute('aria-expanded', 'false')
			trigger.focus()
		} else if (event.key === 'Tab') {
			const list = items()
			const i = list.indexOf(document.activeElement)
			event.preventDefault()
			list[(i + (event.shiftKey ? -1 : 1) + list.length) % list.length].focus()
		}
	})
</script>
```

After a click on "Add comment":

```js
import { checkPattern } from '@ui-sdk/core/testing'

await checkPattern(document.querySelector('[role="dialog"]'), 'dialog')
```

Output (the call throws):

```text
checkPattern found 1 problem with the dialog pattern:
- div#panel[role=dialog]: is modal but has no aria-modal="true", which tells screen readers the page behind it is inert (APG dialog (modal)).
```

With `aria-modal="true"` added to the same markup the check passes. `<Popover>` from
`@ui-sdk/solid/popover` with `modal="trap-focus"` reports the same problem on its content
(`- div#ui-sdk-…-content[role=dialog]: is modal but has no aria-modal="true", …`), while it renders
no `aria-modal`, as its docs describe.

### Versions

- `@ui-sdk/core` 0.1.0-beta.1 (`@ui-sdk/core/testing`), `@ui-sdk/solid` 0.1.0-beta.1
- Chrome for Testing 156.0.8078.4, driven by Playwright 1.64.1

### Expected behavior

A focus trap without an inert page is not a modal dialog in the `aria-modal` sense. The check
should derive modality from what `aria-modal` promises (the page behind is inert, or the element
is a modal `<dialog>`), not from the trap, and then:

- for a trapped dialog whose page stays usable, assert that Tab wraps inside it and that it has
  no `aria-modal="true"` (or skip the `aria-modal` rule);
- for an inert page, keep requiring `aria-modal="true"`, as today.

If `modal="trap-focus"` is instead meant to carry `aria-modal="true"`, the Popover docs and the
component disagree with the check, and one of them should change.
