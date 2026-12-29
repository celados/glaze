> Verified 2026-12-18 on UI SDK 0.1.0-beta.26. Both Checkbox motion tests passed three times without the two zero-duration overrides. Removed the workaround.
> Filed upstream: https://github.com/vercel-labs/ui/issues/511 (2026-11-14).
> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): closed upstream; re-checked on 0.1.0-beta.13 by removing the stand-in: the Checkbox spec's "the tick draws… starting promptly" still fails, so `UPSTREAM-CHECKBOX-INDICATOR-START` stays. Minor.
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): closed upstream, but Glaze's checkbox spec still sees two `transitionrun`s on the tick at 0.1.0-beta.7 without the stand-in (beta.7's `animateIn` leaves a descendant transition that continues a running one). The stand-in (`UPSTREAM-CHECKBOX-INDICATOR-START`) stays; minor, not re-checked on raw UI SDK.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: A freshly mounted `CheckboxIndicator` is styled once before `data-starting-style`, so an enter transition runs backwards first

### What happens

A `CheckboxIndicator` that mounts when its checkbox is checked gets one style pass without
`data-starting-style` before the attribute lands. A transition written the documented way
(the settled pose by default, the hidden pose under `[data-starting-style]`) therefore starts
from the settled value, moves _towards_ the hidden pose while `data-starting-style` is present,
and is then cancelled and reversed once the attribute goes. The enter animation never starts
from the hidden pose: a tick drawn with `stroke-dashoffset` first erases part-way (0 → 0.59),
then draws back over a shortened, reversed transition.

### Minimal reproduction

Solid, `@ui-sdk/solid` parts only, the tick drawn with a CSS transition:

```tsx
import { Checkbox, CheckboxIndicator } from '@ui-sdk/solid/checkbox'

const css = `
[data-slot="checkbox-indicator"] path {
	stroke-dasharray: 1;
	stroke-dashoffset: 0;
	transition: stroke-dashoffset 80ms ease-out;
}
[data-slot="checkbox-indicator"][data-starting-style] path,
[data-slot="checkbox-indicator"][data-ending-style] path {
	stroke-dashoffset: 1;
}
`

export const Example = () => (
	<>
		<style>{css}</style>
		<label>
			<Checkbox>
				<CheckboxIndicator>
					<svg
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="black"
					>
						<path d="M6 12L10 16L18 8" pathLength="1" />
					</svg>
				</CheckboxIndicator>
			</Checkbox>
			Accept
		</label>
	</>
)
```

Click the checkbox and read, every animation frame, the path's computed `stroke-dashoffset`
and whether the indicator has `data-starting-style`, plus the path's `transitionrun` /
`transitioncancel` events (ms from the first frame after the click):

```text
[ms, stroke-dashoffset, data-starting-style]
[36, "0px",        true ]   first frame: drawn, although the starting style says 1
[53, "0.319005px", true ]   the transition runs towards 1 (erasing)
[69, "0.590207px", false]   the attribute is gone; the transition is cancelled...
[86, "0.286786px", false]   ...and reversed from 0.59 back to 0
[103,"0.0731598px",false]
[119,"0px",        false]
events: transitionrun 25, transitioncancel 72, transitionrun 72
```

The same shape in every run (four runs, two page loads): one `transitionrun`, a
`transitioncancel`, a second `transitionrun`. The first frame after the mount reads the
default pose (`0px`) with `data-starting-style` already present in the next one.

### Versions

- `@ui-sdk/solid` 0.1.0-beta.1, `@ui-sdk/core` 0.1.0-beta.1, Solid 2.0.0-rc.21
- Chrome for Testing 156, driven by Playwright 1.64.1

### Expected behavior

The indicator's first style pass includes `data-starting-style` (as `@starting-style` does for
a CSS-only enter), so a transition from the starting pose to the settled pose runs once,
forward, over its full duration: one `transitionrun`, no `transitioncancel`.

### Workaround

Give the starting pose `transition-duration: 0s`: the jump into the starting pose is then
instant, and the enter transition starts from it at full duration.
