> Filed upstream: https://github.com/vercel-labs/ui/issues/532 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7. Glaze's indicator never keyed on `data-activation-direction="none"`, so nothing changes here.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Tabs: the first selection after mount writes `--active-tab-*` before `data-activation-direction` leaves `none`, so the documented indicator CSS never animates it

### What happens

The Tabs docs (Indicator) say to skip the indicator's transitions while
`data-activation-direction="none"` "to avoid animating the first placement":

```css
[data-slot='tabs-indicator'][data-activation-direction='none'] {
	transition: none;
}
```

On the first selection after mount, `TabsIndicator` gets its new `--active-tab-*` values one task
before `data-activation-direction` changes from `none` to `left` / `right` / `up` / `down`. The new
geometry is therefore applied while `transition: none` still holds, and the indicator jumps to the
new tab. Every later selection animates, because the direction is no longer `none` when the
variables change. So the rule meant for the first placement also cancels the first move.

### Minimal reproduction

`@ui-sdk/solid/tabs` with the docs' own indicator CSS, nothing else:

```tsx
import {
	Tabs,
	TabsIndicator,
	TabsList,
	TabsPanel,
	TabsTab,
} from '@ui-sdk/solid/tabs'

const css = `
[data-slot="tabs-list"] { position: relative; display: flex }
[data-slot="tabs-indicator"] {
  position: absolute; top: var(--active-tab-top); left: var(--active-tab-left);
  width: var(--active-tab-width); height: var(--active-tab-height);
  background: rgb(0 0 0 / 0.1); z-index: -1;
  transition-property: top, left, width, height; transition-duration: 200ms;
}
[data-slot="tabs-indicator"][data-activation-direction="none"] { transition: none; }
`

export function Example() {
	return (
		<>
			<style>{css}</style>
			<Tabs defaultValue="Music">
				<TabsList aria-label="Library">
					<TabsTab value="Music">Music</TabsTab>
					<TabsTab value="Podcasts">Podcasts</TabsTab>
					<TabsTab value="Audiobooks">Audiobooks</TabsTab>
					<TabsIndicator />
				</TabsList>
				<TabsPanel value="Music">Music</TabsPanel>
				<TabsPanel value="Podcasts">Podcasts</TabsPanel>
				<TabsPanel value="Audiobooks">Audiobooks</TabsPanel>
			</Tabs>
		</>
	)
}
```

Click Audiobooks once after the page loads: the indicator jumps. Click Podcasts: it slides.

Measured with one sample per animation frame (the indicator's `getBoundingClientRect()` in
`requestAnimationFrame`), three runs per row, Chrome for Testing, 60 Hz:

| Activation  | Input            | Frames between start and end | Settles              |
| ----------- | ---------------- | ---------------------------- | -------------------- |
| `automatic` | first click      | 0 (jump)                     | 37–47 ms (one frame) |
| `automatic` | first ArrowRight | 0 (jump)                     | 7–15 ms              |
| `automatic` | second click     | 10                           | 195–200 ms           |
| `manual`    | first click      | 0 (jump)                     | 46–50 ms             |
| `manual`    | first Enter      | 0 (jump)                     | 13–15 ms             |

A `MutationObserver` on the list shows the order on the first click: the indicator's `style`
(the new `--active-tab-*` values) is written, then about 6 ms later (a separate task)
`data-activation-direction="right"` is set on the list, the indicator and the tabs.

### Versions

- `@ui-sdk/core` 0.1.0-beta.1, `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21
- Chrome for Testing, driven by Playwright 1.64.1

### Expected behavior

Either the direction is set no later than the geometry on a selection, so the documented CSS
animates the first move and only the first placement is instant, or the docs name another signal
for "first placement". As far as we can tell the rule is not needed for the first placement at
all: before the indicator is measured its variables are unset, `left: var(--active-tab-left)` is
`auto`, and a change from `auto` to a length is not interpolated, so the first placement never
slides even without the rule (measured on mount and across server rendering and hydration).
