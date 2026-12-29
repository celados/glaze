import type { Page } from '@playwright/test'

// The native scrollbar guard: nothing Glaze renders shows the platform's
// scrollbar. Every region that can overflow scrolls in Glaze's ScrollArea
// (FF's thin overlay thumb); UI SDK hides the native bar of a viewport that has
// its own scrollbars. The check measures the bar itself: an element shows a
// native scrollbar on an axis when its box gives the bar a gutter (`offsetWidth
// - clientWidth - borders` for the vertical bar, the height twin for the
// horizontal) and the axis scrolls (`overflow: scroll`, or `auto` with content
// past the box, by any amount). A bar hidden by `scrollbar-width: none` or
// `::-webkit-scrollbar { display: none }` takes no gutter, so it is not counted.
//
// Gutters exist only where the browser lays out classic scrollbars: Playwright's
// Chromium hides them (`--hide-scrollbars`) and macOS overlays them. Launch the
// sweep's browser with `SCROLLBAR_LAUNCH`; `findNativeScrollbars` throws when
// the browser still shows no gutter, rather than report a clean page.
//
// Not counted:
// - the page's own scroll (`html`, `body`): it stays the browser's;
// - editing surfaces (`textarea`, `contenteditable`): FF keeps them native
//   scrollers with the platform bar, so Glaze does too;
// - the `EXEMPT` selectors below, each with its reason.
//
// Runs in scripts/site-check.ts (every page, and the popups a component page
// opens) and tests/storybook/native-scrollbars.spec.ts (every story, and every
// story's popups again in a short viewport).

/**
 * Chromium launch options under which scrollbars take a gutter: Playwright's
 * `--hide-scrollbars` left out, overlay scrollbars (macOS) off.
 */
export const SCROLLBAR_LAUNCH = {
	ignoreDefaultArgs: ['--hide-scrollbars'],
	args: ['--disable-features=OverlayScrollbar'],
}

/** Elements allowed to show a native scrollbar, with the reason. */
export const EXEMPT: Record<string, string> = {
	'[data-native-scrollbar-demo]':
		'the Scrollbars page shows the platform bar on purpose, as the problem ScrollArea solves',
}

/** One element showing a native scrollbar: a readable path and the axes. */
export type NativeScrollbar = { at: string; axes: string }

/**
 * In-page: every element showing a native scrollbar. Self-contained, for
 * `page.evaluate(findNativeScrollbars, EXEMPT_SELECTOR)`.
 */
export function findNativeScrollbars(exempt: string): NativeScrollbar[] {
	const describe = (element: Element) => {
		const parts: string[] = []
		for (
			let node: Element | null = element;
			node && node !== document.body && parts.length < 4;
			node = node.parentElement
		) {
			const slot = node.getAttribute('data-slot')
			const role = node.getAttribute('role')
			const label = node.getAttribute('aria-label')
			parts.unshift(
				node.tagName.toLowerCase() +
					(node.id ? `#${node.id}` : '') +
					(slot ? `[data-slot=${slot}]` : '') +
					(role ? `[role=${role}]` : '') +
					(label ? `[aria-label="${label.slice(0, 30)}"]` : ''),
			)
		}
		return parts.join(' > ')
	}
	// The browser must lay out classic scrollbars, or every gutter reads 0.
	const probe = document.createElement('div')
	probe.style.cssText =
		'position:absolute;top:-999px;width:50px;height:50px;overflow:scroll'
	document.body.append(probe)
	const probeGutter = probe.offsetWidth - probe.clientWidth
	probe.remove()
	if (probeGutter <= 0)
		throw new Error(
			'native scrollbar check: this browser gives scrollbars no gutter; launch it with SCROLLBAR_LAUNCH (tests/native-scrollbars.ts)',
		)
	const scrolls = (overflow: string, scroll: number, client: number) =>
		overflow === 'scroll' || (overflow === 'auto' && scroll > client)
	const found: NativeScrollbar[] = []
	for (const element of document.querySelectorAll('*')) {
		if (element === document.documentElement || element === document.body)
			continue
		if (!(element instanceof HTMLElement)) continue
		if (element.clientHeight === 0 || element.clientWidth === 0) continue
		const style = getComputedStyle(element)
		const px = (value: string) => Number.parseFloat(value) || 0
		// The bars' gutters; a pixel or two is the box's rounding, a bar is wider.
		const gutterY =
			element.offsetWidth -
			element.clientWidth -
			px(style.borderLeftWidth) -
			px(style.borderRightWidth)
		const gutterX =
			element.offsetHeight -
			element.clientHeight -
			px(style.borderTopWidth) -
			px(style.borderBottomWidth)
		const y =
			gutterY >= 3 &&
			scrolls(style.overflowY, element.scrollHeight, element.clientHeight)
		const x =
			gutterX >= 3 &&
			scrolls(style.overflowX, element.scrollWidth, element.clientWidth)
		if (!x && !y) continue
		if (!element.checkVisibility({ visibilityProperty: true })) continue
		if (
			element.matches(
				'textarea, [contenteditable]:not([contenteditable="false"])',
			)
		)
			continue
		if (exempt && element.closest(exempt)) continue
		found.push({
			at: describe(element),
			axes: [y && 'y', x && 'x'].filter(Boolean).join('+'),
		})
	}
	return found
}

/** The exemptions as one selector. */
export const EXEMPT_SELECTOR = Object.keys(EXEMPT).join(', ')

/** Every element of the page that shows a native scrollbar. */
export function nativeScrollbars(page: Page) {
	return page.evaluate(findNativeScrollbars, EXEMPT_SELECTOR)
}

/** Popup triggers worth opening: closed, visible, enabled, not links. */
const TRIGGERS = [
	'[aria-haspopup]:not([aria-haspopup="false"])[aria-expanded="false"]',
	'[role="combobox"][aria-expanded="false"]',
].join(', ')

/**
 * Opens each popup trigger inside `within` in turn (at most `limit`), checks
 * the page while it is open, and closes it with Escape. Returns what an open
 * popup added, prefixed with the trigger's name.
 */
export async function nativeScrollbarsInPopups(
	page: Page,
	limit = 12,
	within = 'body',
) {
	const found: NativeScrollbar[] = []
	// Handles, not locators: a handle never waits, so a trigger that a popup
	// replaced is skipped instead of awaited.
	const triggers = await page.evaluateHandle(
		({ within, selector, limit }) =>
			[...(document.querySelector(within)?.querySelectorAll(selector) ?? [])]
				.filter((element) => {
					const box = element.getBoundingClientRect()
					return (
						box.width > 4 &&
						box.height > 4 &&
						!element.closest('a[href]') &&
						!(element as HTMLButtonElement).disabled &&
						element.getAttribute('aria-disabled') !== 'true' &&
						element.checkVisibility({ visibilityProperty: true })
					)
				})
				.slice(0, limit),
		{ within, selector: TRIGGERS, limit },
	)
	const count = await triggers.evaluate((list) => list.length)
	// What the closed page already shows is reported once, by the caller.
	const before = new Set(
		count ? (await nativeScrollbars(page)).map((hit) => hit.at) : [],
	)
	for (let index = 0; index < count; index++) {
		const trigger = (
			await triggers.evaluateHandle((list, at) => list[at]!, index)
		).asElement()
		if (!trigger) continue
		const name = await trigger.evaluate(
			(element) =>
				element.getAttribute('aria-label') ??
				element.textContent?.trim().slice(0, 30) ??
				'',
		)
		await trigger.click({ timeout: 2000 }).catch(() => {})
		const opened = await trigger
			.evaluate((element) => element.getAttribute('aria-expanded') === 'true')
			.catch(() => false)
		if (!opened)
			await trigger.press('ArrowDown', { timeout: 1000 }).catch(() => {})
		// The popup's enter motion: overflow is measured on its final box.
		await page.waitForTimeout(250)
		for (const hit of await nativeScrollbars(page))
			if (!before.has(hit.at))
				found.push({ ...hit, at: `open "${name}": ${hit.at}` })
		await page.keyboard.press('Escape')
		await page.waitForTimeout(100)
	}
	await triggers.dispose()
	return found
}
