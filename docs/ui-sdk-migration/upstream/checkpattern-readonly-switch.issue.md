> Filed upstream: https://github.com/vercel-labs/ui/issues/515 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: the read-only switch passes `checkPattern('switch')`; the `known` entry is removed.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: `checkPattern(root, "switch")` requires Space to toggle a switch with `aria-readonly="true"`

### What happens

`checkPattern` from `@ui-sdk/core/testing` reports a problem on every read-only switch: it
presses Space and demands that `aria-checked` change, whether or not the switch has
`aria-readonly="true"`. A read-only switch that behaves as the Switch docs describe ("`readOnly`
keeps the switch focusable and included in form submissions, while preventing the user from
changing it") therefore cannot pass the check, and neither can `@ui-sdk/solid`'s own `Switch`
with `readOnly`.

### Minimal reproduction

Plain HTML, no framework: a switch that is read-only, so Space must leave it as it is.

```html
<button type="button" role="switch" aria-checked="true" aria-readonly="true">
	Encrypt backups
</button>
```

```js
import { checkPattern } from '@ui-sdk/core/testing'

await checkPattern(document.querySelector('[role="switch"]'), 'switch')
```

Output (the call throws):

```text
checkPattern found 1 problem with the switch pattern:
- button[role=switch] "Encrypt backups": Space should change aria-checked from "true" (APG switch).
```

The same happens with `aria-checked="false"` (`Space should change aria-checked from "false"`),
and with `<Switch readOnly defaultChecked>` from `@ui-sdk/solid/switch` inside a `<label>`
(there the element is printed without its name: `- button[role=switch]: Space should change
aria-checked from "true" (APG switch).`).

### Versions

- `@ui-sdk/core` 0.1.0-beta.1 (`@ui-sdk/core/testing`), `@ui-sdk/solid` 0.1.0-beta.1
- Chrome for Testing 158.0.8127.18, driven by Playwright 1.64.1

### Expected behavior

For a switch with `aria-readonly="true"`, Space must not change `aria-checked`, and the check
should assert that instead (or skip the toggle). The WAI-ARIA `aria-readonly` attribute applies
to `switch` (it inherits from `checkbox`), and the Switch docs' Read-Only section describes
exactly this: focusable, submitted, not changeable. The other switch checks (role, name,
`aria-checked`, focus never falling to the body) still apply.
