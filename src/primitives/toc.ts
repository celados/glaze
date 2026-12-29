import { createEffect, createMemo, createSignal, onCleanup } from 'solid-js'

// `@celados/glaze/primitives/toc`: Glaze's own table-of-contents primitive
// (behavior only: no StyleX, no motion), after Fluid Functionalism's
// TableOfContents (registry/default/table-of-contents.tsx). Two pieces an app
// can use without `@celados/glaze/toc`:
//
// - `createHeadings`: the headings of a container as items, kept in step with
//   its content (FF's `useHeadings`).
// - `createToc`: the scroll spy and the click that goes to a section (FF's
//   spy, one per rail): the last heading whose top has reached the line a
//   click lands it on is the current one, read once per frame, and a click
//   marks its section at once, scrolls to it and hands focus along.
//
// Both are SSR-safe: the server renders the first section as the current one
// and no headings for `createHeadings`, the client agrees on hydration and
// reads the page from its first frame on.

/** One heading or section of a table of contents. */
export type TocItem = {
	/** The heading's id: the link points at `#id`, and the scroll spy reads the element that carries it. */
	id: string
	/** The heading's text. A label cut short in the open list shows whole in a tooltip. */
	label: string
	/**
	 * The heading's depth (`2` for an `<h2>`, `3` for an `<h3>`). Levels count
	 * from the shallowest depth in the list, so a page of h2 and h3 reads as
	 * levels 1 and 2; up to 3 levels show (a deeper heading draws as level 3).
	 * Omitted, the item sits at the shallowest depth.
	 */
	depth?: number
}

/** The shallowest heading depth in `items` (`0` when empty or when none has a depth). */
export function tocMinDepth(items: readonly Pick<TocItem, 'depth'>[]): number {
	let min = Infinity
	for (const item of items)
		if (item.depth !== undefined) min = Math.min(min, item.depth)
	return Number.isFinite(min) ? min : 0
}

/** The level (1 to 3) a heading of `depth` draws at, counted from `minDepth`. */
export function tocLevel(
	depth: number | undefined,
	minDepth: number,
): 1 | 2 | 3 {
	const level = (depth ?? minDepth) - minDepth + 1
	return level <= 1 ? 1 : level === 2 ? 2 : 3
}

// ─── Headings ────────────────────────────────────────────────────────────────

/** Options for `createHeadings`. */
export type TocHeadingsOptions = {
	/** The headings to list, as a CSS selector, read reactively. Defaults to `'h2, h3'`. */
	selector?: () => string
}

const sameItems = (a: readonly TocItem[], b: readonly TocItem[]) =>
	a.length === b.length &&
	a.every(
		(item, index) =>
			item.id === b[index]!.id &&
			item.label === b[index]!.label &&
			item.depth === b[index]!.depth,
	)

const headingDepth = (element: Element) => {
	const match = /^H([1-6])$/.exec(element.tagName)
	return match ? Number(match[1]) : 1
}

/**
 * The headings inside `container` as items, kept in step with its content: for
 * a page whose sections are not known ahead (rendered Markdown, an editor).
 * Only headings with an id and some text are listed, and only the first of a
 * repeated id (a link can lead to that one only). It watches the container's
 * children, text and ids, so the list follows a heading as it is typed,
 * renamed or removed. `depth` is the heading's own (`<h2>` is 2); `<Toc>`
 * counts levels from the shallowest found. Empty on the server and until the
 * first frame after mount.
 */
export function createHeadings(
	container: () => HTMLElement | null | undefined,
	options: TocHeadingsOptions = {},
): () => readonly TocItem[] {
	const [items, setItems] = createSignal<readonly TocItem[]>([], {
		equals: sameItems,
		ownedWrite: true,
	})
	createEffect(
		() => ({ root: container(), selector: options.selector?.() ?? 'h2, h3' }),
		({ root, selector }) => {
			if (!root || typeof MutationObserver === 'undefined') return
			const read = () => {
				const seen = new Set<string>()
				const found: TocItem[] = []
				// An unchanged heading keeps its item, so a keyed list re-renders
				// only the row whose heading changed.
				const previous = new Map(items().map((item) => [item.id, item]))
				for (const element of root.querySelectorAll<HTMLElement>(selector)) {
					const label = element.textContent?.trim() ?? ''
					if (!element.id || seen.has(element.id) || !label) continue
					seen.add(element.id)
					const depth = headingDepth(element)
					const kept = previous.get(element.id)
					found.push(
						kept && kept.label === label && kept.depth === depth
							? kept
							: { id: element.id, label, depth },
					)
				}
				setItems(found)
			}
			const frame = requestAnimationFrame(read)
			const observer = new MutationObserver(read)
			observer.observe(root, {
				childList: true,
				subtree: true,
				characterData: true,
				attributeFilter: ['id'],
			})
			return () => {
				cancelAnimationFrame(frame)
				observer.disconnect()
			}
		},
	)
	return items
}

// ─── Scroll spy ──────────────────────────────────────────────────────────────

/** What the reader does to take a scroll over from a click's. */
const TAKE_OVER = ['wheel', 'touchmove', 'keydown'] as const
/** Where a heading lands below the top edge on a click, without a `scroll-margin-top` of its own. */
const LANDING = 24
/**
 * With no scroll event for this long, a scroll a click started is over. Where
 * the browser reports the end itself (`scrollend`), the wait is only the net
 * under it: frames stall in a background tab.
 */
const SCROLL_SETTLE = 150
const SCROLL_SETTLE_NET = 1000

/**
 * What scrolls `element` into view: its nearest ancestor that scrolls on the y
 * axis and holds more than it shows, or `null` for the window. An `overflow-x`
 * wrapper that scrolls nothing vertically is passed over.
 */
export function tocScrollerOf(
	element: Element | null | undefined,
): HTMLElement | null {
	if (typeof window === 'undefined') return null
	for (let node = element?.parentElement; node; node = node.parentElement) {
		if (node === document.body || node === document.documentElement) return null
		const { overflowY } = window.getComputedStyle(node)
		const scrolls =
			overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay'
		if (scrolls && node.scrollHeight > node.clientHeight + 1) return node
	}
	return null
}

/**
 * How much larger an element is drawn than it is laid out: 1, unless an
 * ancestor scales it. Rects are read in drawn px and transforms and scroll
 * offsets are layout px, so every distance crosses through this.
 */
export function tocDrawnScale(element: HTMLElement) {
	return element.offsetHeight
		? element.getBoundingClientRect().height / element.offsetHeight
		: 1
}

/**
 * Where a heading lands below the top edge on a click, in layout px: its own
 * `scroll-margin-top` (the line the browser's hash links and find use too: a
 * sticky header's height plus some air), else 24px. A section counts as the
 * current one from the moment its heading reaches that line.
 */
function landingOf(heading: Element) {
	const margin = Number.parseFloat(
		window.getComputedStyle(heading).scrollMarginTop,
	)
	return margin > 0 ? margin : LANDING
}

/**
 * Hands focus to a heading, as the browser's own fragment navigation does, so
 * the next Tab goes on from the section. A heading that takes no focus gets
 * `tabindex="-1"` for as long as it holds it, focused without a ring
 * (`focusVisible: false`). In text being edited the heading is no stop of its
 * own: the caret goes to its start, as an editor's outline does. The scroll
 * under way stays the one that moves the page.
 */
function focusHeading(heading: HTMLElement) {
	if (heading.isContentEditable) {
		let host = heading
		while (host.parentElement?.isContentEditable) host = host.parentElement
		host.focus({ preventScroll: true })
		window.getSelection()?.collapse(heading, 0)
		return
	}
	if (!heading.hasAttribute('tabindex')) {
		heading.setAttribute('tabindex', '-1')
		heading.addEventListener(
			'blur',
			() => heading.removeAttribute('tabindex'),
			{
				once: true,
			},
		)
	}
	// TypeScript's DOM types lag the option.
	const options: FocusOptions & { focusVisible?: boolean } = {
		preventScroll: true,
		focusVisible: false,
	}
	heading.focus(options)
}

const reducedMotion = () =>
	typeof matchMedia !== 'undefined' &&
	matchMedia('(prefers-reduced-motion: reduce)').matches

/** Options for `createToc`. */
export type TocOptions = {
	/** The sections' heading ids, in page order, read reactively. */
	ids: () => readonly string[]
	/**
	 * The current section when the app tracks it itself, read reactively: an id,
	 * or `null` for none. `undefined` (or the option omitted) follows the scroll.
	 */
	activeId?: () => string | null | undefined
	/**
	 * Called when the current section changes: the scroll reached another one,
	 * or a link was followed. Called in the frame the scroll is read, ahead of
	 * the render the change asks for; with `activeId` set it is how the app
	 * hears the spy (the spy runs only when this is passed or `activeId` is
	 * not set).
	 */
	onActiveChange?: (id: string | null) => void
}

/** The state and actions `createToc` returns. */
export type TocState = {
	/** The current section's id: the controlled `activeId`, else the spy's (the first section until it reads the page). */
	activeId: () => string | null
	/** Whether `id` is the current section. */
	isActive: (id: string) => boolean
	/**
	 * Follows a click on the link to `id`: marks its section at once, scrolls
	 * the heading to its `scroll-margin-top` (24px without one), smoothly unless
	 * motion is reduced, and replaces the address hash without a history entry
	 * when the window scrolls (an element that scrolls the headings, a pane or a
	 * preview, leaves the address alone). The spy stands aside until that
	 * scroll ends. A link followed from the keyboard (a click count of 0) hands
	 * focus to its heading. A modified or already prevented click is left to
	 * the browser. Returns whether it took the click.
	 */
	navigate: (event: MouseEvent, id: string) => boolean
	/**
	 * What scrolls the headings: the nearest ancestor of the first heading that
	 * scrolls on the y axis and holds more than it shows, or `null` for the
	 * window. Kept, and looked up again when the content, that element or the
	 * window resizes, so a pane that starts to scroll as its content grows is
	 * picked up.
	 */
	scroller: () => HTMLElement | null
}

/**
 * The scroll spy and section navigation of a table of contents.
 *
 * The current section is the last one whose heading's top has reached the line
 * a click lands it on, the first section above that, and the last one at the
 * end of the scroll, read once per frame. Scrolls are heard from the whole page
 * and only those that move the headings count (the window's, or an element's
 * around them), so a list's own scroll or a code block's never moves it.
 * SSR-safe: the first section is the current one on the server and until the
 * first frame.
 */
export function createToc(options: TocOptions): TocState {
	const ids = createMemo(() => options.ids(), {
		equals: (a, b) =>
			a.length === b.length && a.every((id, index) => id === b[index]),
	})
	// The spy's answer, kept while the ids change if the section is still there.
	const [spied, setSpied] = createSignal<string | null>(
		(previous?: string | null) => {
			const list = ids()
			return previous != null && list.includes(previous)
				? previous
				: (list[0] ?? null)
		},
		{ ownedWrite: true },
	)
	const controlled = createMemo(() => options.activeId?.())
	const activeId = createMemo(() => {
		const value = controlled()
		return value !== undefined ? value : spied()
	})

	// What the spy last answered and whether the app holds the answer, for the
	// frame the spy reads in: a signal's read lags its write until the flush.
	let last: string | null = null
	let held = false
	createEffect(
		() => ({ id: activeId(), held: controlled() !== undefined }),
		(now) => {
			last = now.id
			held = now.held
		},
	)

	const select = (id: string | null) => {
		if (id === last) return
		last = id
		if (!held) setSpied(id)
		options.onActiveChange?.(id)
	}

	// What scrolls the headings, kept for the heading it was found from.
	let cache: { id: string; element: HTMLElement | null } | null = null
	const scrollerFor = (id: string) => {
		if (typeof document === 'undefined') return null
		const heading = document.getElementById(id)
		if (!heading) return null
		if (cache?.id !== id) cache = { id, element: tocScrollerOf(heading) }
		return cache.element
	}
	const scroller = () => scrollerFor(ids()[0] ?? '')

	// Looked up again whenever the content, the element that scrolls it or the
	// window resizes.
	createEffect(
		() => ids()[0] ?? '',
		(first) => {
			if (!first || typeof ResizeObserver === 'undefined') return
			let watched: HTMLElement | null = null
			const observer = new ResizeObserver(() => refresh())
			const refresh = () => {
				cache = null
				const next = scrollerFor(first)
				if (next === watched) return
				if (watched) observer.unobserve(watched)
				if (next) observer.observe(next)
				watched = next
			}
			const content = document.getElementById(first)?.parentElement
			if (content) observer.observe(content)
			refresh()
			window.addEventListener('resize', refresh)
			return () => {
				observer.disconnect()
				window.removeEventListener('resize', refresh)
			}
		},
	)

	// A click marks its section at once and scrolls there. Until that scroll
	// settles the spy stands aside, or the mark would run through every
	// section on the way; it reads again on the next scroll, so a section too
	// close to the end to reach the top keeps the mark the click gave it.
	let locked = false
	let lockTimer = 0
	onCleanup(() => clearTimeout(lockTimer))

	const spying = createMemo(() =>
		options.activeId?.() === undefined || options.onActiveChange
			? ids().join('\n')
			: null,
	)
	createEffect(
		() => spying(),
		(key) => {
			if (key === null || typeof window === 'undefined') return
			const list = key ? key.split('\n') : []
			const first = () => document.getElementById(list[0] ?? '')
			let frame = 0
			const read = () => {
				frame = 0
				if (locked) return
				const root = scrollerFor(list[0] ?? '')
				const top = root ? root.getBoundingClientRect().top : 0
				const scale = root ? tocDrawnScale(root) : 1
				let current = list[0] ?? null
				for (const id of list) {
					const heading = document.getElementById(id)
					if (!heading) continue
					if (
						heading.getBoundingClientRect().top <=
						top + landingOf(heading) * scale + 1
					)
						current = id
				}
				// At the end of the scroll the last section is the current one, even
				// when it is too short to reach the top.
				const scrolling = root ?? document.scrollingElement
				if (
					scrolling &&
					scrolling.scrollHeight > scrolling.clientHeight + 1 &&
					scrolling.scrollTop + scrolling.clientHeight >=
						scrolling.scrollHeight - 1
				)
					current = list.at(-1) ?? current
				select(current)
			}
			const reportsEnd = 'onscrollend' in window
			const release = () => {
				clearTimeout(lockTimer)
				locked = false
			}
			const moves = (event: Event) => {
				const target = event.target
				if (target === document) return true
				const heading = first()
				return !!heading && target instanceof Node && target.contains(heading)
			}
			const onScrollEnd = (event: Event) => {
				if (moves(event)) release()
			}
			const onScroll = (event: Event) => {
				if (event.type === 'scroll' && !moves(event)) return
				if (locked) {
					clearTimeout(lockTimer)
					lockTimer = window.setTimeout(
						release,
						reportsEnd ? SCROLL_SETTLE_NET : SCROLL_SETTLE,
					)
					return
				}
				if (!frame) frame = requestAnimationFrame(read)
			}
			// The reader taking the scroll over (a wheel, a swipe, a key) ends the
			// click's scroll: from there the spy reads again, or a scroll that
			// carried on past the clicked section would keep its mark.
			const takeOver = () => {
				if (locked) release()
			}
			frame = requestAnimationFrame(read)
			const listen = { capture: true, passive: true }
			document.addEventListener('scroll', onScroll, listen)
			document.addEventListener('scrollend', onScrollEnd, listen)
			window.addEventListener('resize', onScroll)
			for (const type of TAKE_OVER)
				document.addEventListener(type, takeOver, listen)
			return () => {
				cancelAnimationFrame(frame)
				document.removeEventListener('scroll', onScroll, listen)
				document.removeEventListener('scrollend', onScrollEnd, listen)
				window.removeEventListener('resize', onScroll)
				for (const type of TAKE_OVER)
					document.removeEventListener(type, takeOver, listen)
			}
		},
	)

	const navigate = (event: MouseEvent, id: string) => {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		)
			return false
		const heading = document.getElementById(id)
		if (!heading) return false
		event.preventDefault()
		const root = tocScrollerOf(heading)
		const behavior: ScrollBehavior = reducedMotion() ? 'auto' : 'smooth'
		const landing = landingOf(heading)
		locked = true
		clearTimeout(lockTimer)
		lockTimer = window.setTimeout(() => {
			locked = false
		}, SCROLL_SETTLE)
		if (root) {
			const top =
				root.scrollTop +
				(heading.getBoundingClientRect().top -
					root.getBoundingClientRect().top) /
					tocDrawnScale(root) -
				landing
			root.scrollTo({ top, behavior })
		} else {
			window.scrollTo({
				top: window.scrollY + heading.getBoundingClientRect().top - landing,
				behavior,
			})
			// The address follows a link on the page itself, without a history
			// entry per section read.
			window.history.replaceState(window.history.state, '', `#${id}`)
		}
		select(id)
		if (event.detail === 0) focusHeading(heading)
		return true
	}

	return {
		activeId,
		isActive: (id) => activeId() === id,
		navigate,
		scroller,
	}
}
