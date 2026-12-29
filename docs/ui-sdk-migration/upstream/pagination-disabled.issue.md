> Filed upstream: https://github.com/vercel-labs/ui/issues/522 (2026-11-14).
> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): fixed in 0.1.0-beta.8: Pagination takes `disabled` (every page and step does what a step at its end does; the root gets `data-disabled`). Glaze's own `disabled` is replaced by UI SDK's: `src/components/pagination.tsx` passes it through and only dims the pager.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw `@ui-sdk/solid/pagination`: no `disabled` option, and Enter on a page with `aria-disabled="true"` still moves to it).

Title: Pagination: an explicit `disabled` for the whole pagination (feature request)

### What I'd like

A `disabled` prop on `Pagination` (and, ideally, on each part) that turns the pagination off
as a unit, the way a disabled form control is off: while a list is loading, or while a filter
the pages depend on is being edited.

Today there is no such option, and the attribute an app would reach for does not do it: a part
the app marks `aria-disabled="true"` looks disabled to assistive technology but still pages
when it is pressed.

### Expected behaviour

With `disabled` on the root (or on one part, for that part only):

- **Keyboard**: each page and step says `aria-disabled="true"` and carries `data-disabled`, as
  a step at its end does today. Enter and Space on it do nothing and `onPageChange` is not
  called. Whether disabled parts leave the tab order (`tabindex="-1"`) or stay focusable as the
  end steps do is your call; please document it either way.
- **`getHref`**: a disabled part rendered as a link does not navigate. Its `href` is removed,
  as for a step at its end, so a plain click, a modified click (Ctrl/Cmd, Shift) and a middle
  click open nothing.
- **Router `render`**: the pagination's click handler calls `preventDefault()` on a disabled
  part before the router link sees the click (as it does for a step at its end), so a router
  `Link` leaves it alone; the same for `auxclick`, so a middle click opens no tab.
- **Controller calls**: `setPage`, `next`, `previous`, `first` and `last` on a
  `createPaginationController()` controller are either ignored while disabled or still page
  (an app may want to move a disabled pager programmatically). Please pick one and document
  it; I'd expect them to still work, since the app owns the controller.
- **State**: the render functions' state carries `disabled` for every part, so an app can
  style a disabled page as it styles a disabled step.

### Today: `aria-disabled` on a page does not stop it

`@ui-sdk/solid@0.1.0-beta.1`, `solid-js` / `@solidjs/web` `2.0.0-rc.21`, development server
and production build alike.

```tsx
import {
	Pagination,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationList,
} from '@ui-sdk/solid/pagination'
import { createSignal, For } from 'solid-js'

export function App() {
	const [page, setPage] = createSignal(1)
	return (
		<>
			<Pagination
				aria-label="Pagination"
				pageCount={10}
				page={page()}
				onPageChange={(next) => setPage(next)}
			>
				<PaginationList>
					{({ items }) => (
						<For each={items}>
							{(item) => (
								<PaginationItem>
									{typeof item === 'number' ? (
										<PaginationLink page={item} aria-disabled="true" />
									) : (
										<PaginationEllipsis />
									)}
								</PaginationItem>
							)}
						</For>
					)}
				</PaginationList>
			</Pagination>
			<output>{page()}</output>
		</>
	)
}
```

1. Tab to page 2 (it is focusable and announced as dimmed/unavailable).
2. Press Enter.

**Expected** (with a disabled option): the page stays 1. **Actual**: the page becomes 2, the
`output` reads 2 and page 2 gets `aria-current="page"`. The same happens on Space and on a
click that reaches it.

### Workaround

The app cancels the press itself: an `onClick` (and `onAuxClick`, for links) on each part
that calls `preventDefault()`, which the pagination honours, or `details.cancel()` in
`onPageChange`. Both work, but every app has to know to do it, and to repeat it on each part
and on `auxclick` for links.
