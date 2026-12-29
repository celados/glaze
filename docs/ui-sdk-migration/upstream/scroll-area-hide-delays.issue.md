> Filed upstream: https://github.com/vercel-labs/ui/issues/526 (2026-11-14).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Scroll Area: separate hide delays after the pointer leaves and after scrolling stops

### What happens

`scrollHideDelay` is one delay for two moments: the pointer leaving the scroll area and scrolling
stopping (`type="hover"`). Many scrollbar designs linger differently after each: they hide soon
after the pointer leaves (the pointer has gone elsewhere) but stay a while after a scroll, so the
reader sees where the scroll ended. With one delay, a design has to pick one of the two timings
for both.

Styling cannot tell them apart either: when the scrollbar hides after a scroll, `data-scrolling`
leaves in the same update as `data-visible` (with `scrollHideDelay={0}`), or long before it (with
a delay), so at the moment `data-visible` goes there is no attribute that says why it went.

### Measurement

`@ui-sdk/solid/scroll-area` with `type="hover"`, one vertical scrollbar, attributes observed with a
`MutationObserver`, five runs each (times from the event that ends the showing):

| `scrollHideDelay` | Pointer leaves (no scroll): `data-visible` removed | One scroll (pointer elsewhere): `data-scrolling` removed | `data-visible` removed  |
| ----------------- | -------------------------------------------------- | -------------------------------------------------------- | ----------------------- |
| default (600)     | 601–603ms                                          | 150–153ms                                                | 752–755ms               |
| 0                 | in the leave's own task                            | 151–154ms                                                | 151–154ms (same update) |

So a scrollbar that should hide 160ms after a leave and 600ms after the last scroll can have one
or the other, not both.

### Minimal reproduction

```tsx
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'

export function List() {
	return (
		<ScrollArea style={{ width: '280px', height: '200px' }} scrollHideDelay={0}>
			<ScrollAreaViewport aria-label="List">
				<ScrollAreaContent>
					{Array.from({ length: 40 }, (_, i) => (
						<div style={{ height: '36px' }}>Row {i + 1}</div>
					))}
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar style={{ width: '10px' }}>
				<ScrollAreaThumb />
			</ScrollAreaScrollbar>
		</ScrollArea>
	)
}
```

```css
[data-slot='scroll-area-scrollbar'] {
	opacity: 0;
	transition: opacity 120ms 160ms;
}
[data-slot='scroll-area-scrollbar'][data-visible] {
	opacity: 1;
	transition-delay: 0s;
}
```

Scroll the list with the pointer outside it and stop: the scrollbar starts fading 160ms after
`data-scrolling` goes, the same as after the pointer leaves. There is no selector that gives the
after-scroll case a longer `transition-delay`.

### Versions

`@ui-sdk/core` and `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21, Chrome for Testing.

### Expected

One of:

- two delays, for example `scrollHideDelay` (after scrolling stops) and `hoverHideDelay` (after
  the pointer leaves), with `scrollHideDelay` alone keeping today's meaning for both when the
  other is not given; or
- a state attribute on the scrollbar while it is held visible by the delay, saying why (for
  example `data-lingering="scroll"` / `"hover"`), so styles can time the hide per case.

A workaround today needs two registered custom properties transitioned on `data-visible` and on
the root's `data-scrolling`, with the scrollbar's `opacity` the larger of the two.
