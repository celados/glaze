import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// NavigationMenu on UI SDK (docs/ui-sdk-migration/components/navigation-menu.md):
// the shared viewport, the pill, the motion tokens, pointer opening and
// Glaze's layering. Keyboard, focus and ARIA are the conformance contract
// (tests/conformance/navigation-menu.contract.ts).

const story = (name: string) => `fluid-navigation-menu--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

function generatedMs(key: string) {
	const source = readFileSync(
		new URL('../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const value = new RegExp(`\\b${key}: '(\\d+)ms'`).exec(source)?.[1]
	if (!value) throw new Error(`motion.${key} not found in tokens.stylex.ts`)
	return Number(value)
}

const viewport = (page: Page) =>
	page.locator('[data-slot="navigation-menu-viewport"]')
const trigger = (page: Page, name: string) =>
	page.getByRole('button', { name, exact: true })
const size = (page: Page) =>
	viewport(page).evaluate((n) => {
		const box = n.getBoundingClientRect()
		return `${Math.round(box.width)}x${Math.round(box.height)}`
	})

test.describe('NavigationMenu', () => {
	test('the pointer moves between panels through one viewport that resizes', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		await trigger(page, 'Guides').hover()
		await expect(page.locator('[data-readout="value"]')).toHaveText('guides')
		await expect(page.getByRole('link', { name: /Introduction/ })).toBeVisible()
		await expect.poll(() => size(page)).toBe('280x160')
		await viewport(page).evaluate((n) => ((n as any).__marked = true))
		await trigger(page, 'Components').hover()
		await expect(page.locator('[data-readout="value"]')).toHaveText(
			'components',
		)
		await expect.poll(() => size(page)).toBe('520x112')
		expect(await viewport(page).evaluate((n) => !!(n as any).__marked)).toBe(
			true,
		)
		await expect(page.getByRole('link', { name: 'Tabs' })).toBeVisible()
		done()
	})

	test('the viewport resizes on the moderate spring token, and not under reduced motion', async ({
		page,
	}) => {
		const done = await open(page, 'open')
		const travel = `${generatedMs('moderateSpringDuration') / 1000}s`
		await expect(viewport(page)).toBeVisible()
		const timing = await viewport(page).evaluate((n) => {
			const style = getComputedStyle(n)
			return [style.transitionProperty, style.transitionDuration]
		})
		expect(timing).toEqual([
			'width, height, left, top, opacity, scale',
			Array(6).fill(travel).join(', '),
		])
		await page.emulateMedia({ reducedMotion: 'reduce' })
		expect(
			await viewport(page).evaluate(
				(n) => getComputedStyle(n).transitionProperty,
			),
		).toBe('opacity')
		done()
	})

	test('the pill sits under the open trigger and the chevron turns over', async ({
		page,
	}) => {
		const done = await open(page, 'open')
		const pill = page.locator('[data-slot="navigation-menu-indicator"]')
		await expect(pill).toHaveAttribute('data-visible', '')
		await expect
			.poll(async () => {
				const a = (await pill.boundingBox())!
				const b = (await trigger(page, 'Guides').boundingBox())!
				return Math.round(a.x - b.x) + Math.round(a.width - b.width)
			})
			.toBe(0)
		const chevron = trigger(page, 'Guides').locator('svg')
		await expect
			.poll(() => chevron.evaluate((n) => getComputedStyle(n).rotate))
			.toBe('180deg')
		done()
	})

	test('a click right after a hover keeps the panel open; a later click closes it', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const guides = trigger(page, 'Guides')
		await guides.hover()
		await expect(guides).toHaveAttribute('aria-expanded', 'true')
		await guides.click()
		await expect(guides).toHaveAttribute('aria-expanded', 'true')
		await page.waitForTimeout(400)
		await guides.click()
		await expect(guides).toHaveAttribute('aria-expanded', 'false')
		done()
	})

	test('a disabled trigger takes no pointer input', async ({ page }) => {
		const done = await open(page, 'disabled-item')
		const components = trigger(page, 'Components')
		await expect(components).toBeDisabled()
		await components.hover({ force: true })
		await components.click({ force: true })
		await expect(components).toHaveAttribute('aria-expanded', 'false')
		expect(await components.evaluate((n) => getComputedStyle(n).opacity)).toBe(
			'0.5',
		)
		done()
	})

	test('without a viewport the panel opens as its own popup on the surface', async ({
		page,
	}) => {
		const done = await open(page, 'no-viewport')
		await expect(viewport(page)).toHaveCount(0)
		await trigger(page, 'Guides').click()
		const panel = page.locator('[data-slot="navigation-menu-content"]')
		await expect(panel).toBeVisible()
		expect(
			await panel.evaluate((n) => getComputedStyle(n).backgroundColor),
		).not.toBe('rgba(0, 0, 0, 0)')
		const below = (await panel.boundingBox())!.y
		const bar = (await trigger(page, 'Guides').boundingBox())!
		expect(below).toBeGreaterThanOrEqual(bar.y + bar.height)
		done()
	})

	test('a long panel stops at the space below the bar and its body scrolls in ScrollArea, in the viewport and without one', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1000, height: 180 })
		for (const name of ['default', 'no-viewport']) {
			const done = await open(page, name)
			await trigger(page, 'Guides').click()
			const panel = page.locator('[data-slot="navigation-menu-content"]')
			await expect(panel).toBeVisible()
			await expect(
				page.getByRole('link', { name: /Introduction/ }),
			).toBeVisible()
			// The panel stops at the room; its body scrolls in Glaze's ScrollArea
			// (the scroller inside it, native bar hidden), not the panel itself.
			await expect
				.poll(() =>
					panel.evaluate((n) => {
						const box = n.getBoundingClientRect()
						const scroller = [...n.querySelectorAll('*')].find((el) =>
							/auto|scroll/.test(getComputedStyle(el).overflowY),
						)
						return {
							panelScrolls: /auto|scroll/.test(getComputedStyle(n).overflowY),
							scrolls:
								!!scroller && scroller.scrollHeight > scroller.clientHeight + 1,
							nativeBar:
								!!scroller &&
								getComputedStyle(scroller).scrollbarWidth !== 'none',
							inside: box.bottom <= window.innerHeight + 1,
						}
					}),
				)
				.toEqual({
					panelScrolls: false,
					scrolls: true,
					nativeBar: false,
					inside: true,
				})
			done()
		}
	})

	test("an app's body styles widen the panel past 560px, never past the window, with no sideways scroll", async ({
		page,
	}) => {
		const measure = () =>
			page.locator('[data-slot="navigation-menu-content"]').evaluate((n) => {
				const scroller = [...n.querySelectorAll('*')].find((el) =>
					/auto|scroll/.test(getComputedStyle(el).overflowX),
				)
				return {
					width: Math.round(n.getBoundingClientRect().width),
					room: window.innerWidth - 32,
					sideways:
						!!scroller && scroller.scrollWidth > scroller.clientWidth + 1,
				}
			})
		await page.setViewportSize({ width: 1280, height: 800 })
		const done = await open(page, 'wide-panel')
		await expect(page.getByRole('link', { name: /Accordion/ })).toBeVisible()
		// The body asks for 800px (four columns): the panel follows it.
		await expect.poll(async () => (await measure()).width).toBe(800)
		expect((await measure()).sideways).toBe(false)
		// A narrow window: the panel stops 32px short of it, still unscrolled.
		await page.setViewportSize({ width: 600, height: 800 })
		await expect
			.poll(async () => {
				const m = await measure()
				return m.width <= m.room && !m.sideways
			})
			.toBe(true)
		done()
	})

	test('the current page link reads as current', async ({ page }) => {
		const done = await open(page, 'default')
		await expect(page.getByRole('link', { name: 'Blog' })).toHaveAttribute(
			'aria-current',
			'page',
		)
		done()
	})

	test("a link in the bar wears a trigger's look, not a panel row's", async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const link = page.getByRole('link', { name: 'Blog' })
		const label = link.locator('span').first()
		const height = (locator: typeof link) =>
			locator.evaluate((node) => node.getBoundingClientRect().height)
		const color = (locator: typeof link) =>
			locator.evaluate((node) => getComputedStyle(node).color)
		const weight = () =>
			label.evaluate((node) => getComputedStyle(node).fontVariationSettings)
		const guides = trigger(page, 'Guides')
		const muted = await color(guides)
		// Current: a trigger's height, the foreground, the weight it has at rest.
		expect(await height(link)).toBe(await height(guides))
		expect(await color(link)).not.toBe(muted)
		const currentWeight = await weight()
		// Not current: muted like a trigger at rest.
		await link.evaluate((node) => node.removeAttribute('aria-current'))
		await expect.poll(() => color(link)).toBe(muted)
		expect(await weight()).toBe(currentWeight)
		done()
	})

	test('currentSection sets aria-current="true" and marks a trigger and a bar link, while current page wins', async ({
		page,
	}) => {
		const done = await open(page, 'current-section')
		const nav = page.getByRole('navigation', { name: 'Trigger section' })
		const guides = nav.getByRole('button', { name: 'Guides', exact: true })
		const components = nav.getByRole('button', {
			name: 'Components',
			exact: true,
		})
		const blog = nav.getByRole('link', { name: 'Blog', exact: true })
		const pricing = nav.getByRole('link', { name: 'Pricing', exact: true })

		const color = (locator: typeof guides) =>
			locator.evaluate((node) => getComputedStyle(node).color)
		const before = (locator: typeof guides) =>
			locator.evaluate((node) => {
				const s = getComputedStyle(node, '::before')
				return { content: s.content, height: s.height, width: s.width }
			})

		await expect(guides).toHaveAttribute('data-current-section', '')
		await expect(guides).toHaveAttribute('aria-current', 'true')
		await expect(components).not.toHaveAttribute('aria-current')
		await expect(blog).toHaveAttribute('data-current-section', '')
		await expect(blog).toHaveAttribute('aria-current', 'true')
		await expect(pricing).toHaveAttribute('aria-current', 'page')
		await expect(pricing).not.toHaveAttribute('data-current-section')

		const muted = await color(components)
		expect(await color(guides)).not.toBe(muted)
		expect(await color(blog)).not.toBe(muted)
		expect((await before(guides)).content).toBe('""')
		expect((await before(guides)).height).toBe('2px')
		expect((await before(components)).content).toBe('none')
		expect((await before(blog)).content).toBe('""')
		expect((await before(blog)).height).toBe('2px')
		expect((await before(pricing)).content).toBe('none')

		// Vertical bar puts the 2px mark on the inline-start edge; exact `current`
		// wins over `currentSection` when both are set.
		const vertical = page.getByRole('navigation', { name: 'Vertical section' })
		const vGuides = vertical.getByRole('button', {
			name: 'Guides',
			exact: true,
		})
		const vPricing = vertical.getByRole('link', {
			name: 'Pricing',
			exact: true,
		})
		await expect(vGuides).toHaveAttribute('aria-current', 'true')
		expect((await before(vGuides)).content).toBe('""')
		expect((await before(vGuides)).width).toBe('2px')
		await expect(vPricing).toHaveAttribute('aria-current', 'page')
		await expect(vPricing).not.toHaveAttribute('data-current-section')
		expect((await before(vPricing)).content).toBe('none')
		done()
	})

	test('a controller opens a panel from outside', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Browse components' }).click()
		await expect(page.locator('[data-readout="value"]')).toHaveText(
			'components',
		)
		await expect(trigger(page, 'Components')).toHaveAttribute(
			'aria-expanded',
			'true',
		)
		done()
	})

	test('bar styles change resting ink without retinting the panel', async ({
		page,
	}) => {
		const done = await open(page, 'bar-styles')
		const guides = trigger(page, 'Guides')
		const docs = page.getByRole('link', { name: 'Docs' })
		const color = (locator: typeof guides) =>
			locator.evaluate((node) => getComputedStyle(node).color)
		const foreground = await color(page.getByRole('link', { name: 'Blog' }))
		const resting = await color(guides)
		expect(await color(docs)).toBe(resting)
		expect(resting).not.toBe(foreground)
		await docs.hover()
		await expect.poll(() => color(docs)).toBe(foreground)
		await guides.click()
		const intro = page.getByRole('link', { name: /Introduction/ })
		await intro.hover()
		await expect.poll(() => color(guides)).toBe(foreground)
		expect(await color(intro)).toBe(foreground)
		expect(await color(intro.locator('span').last())).not.toBe(resting)
		done()
	})

	test('featured card shares the panel highlight and closes on same-page navigation', async ({
		page,
	}) => {
		const done = await open(page, 'featured-card')
		const guides = trigger(page, 'Guides')
		await guides.click()
		const featured = page.getByRole('link', { name: /Fluid Functionalism/ })
		const intro = page.getByRole('link', { name: /Introduction/ })
		const highlight = page.locator(
			`[data-slot="navigation-menu-content"] ${HIGHLIGHT}`,
		)
		for (const link of [featured, intro, featured]) {
			await link.hover()
			await expect(highlight).toHaveCSS('opacity', '1')
			await expect
				.poll(async () => {
					const a = (await highlight.boundingBox())!
					const b = (await link.boundingBox())!
					return Math.max(
						Math.abs(a.x - b.x),
						Math.abs(a.y - b.y),
						Math.abs(a.width - b.width),
						Math.abs(a.height - b.height),
					)
				})
				.toBeLessThanOrEqual(1)
		}

		await featured.click()
		await expect(page).toHaveURL(/#featured-design-system$/)
		await expect(guides).toHaveAttribute('aria-expanded', 'false')
		await expect(featured).toBeHidden()
		await guides.focus()
		await page.keyboard.press('Enter')
		await page.keyboard.press('Tab')
		await expect(featured).toBeFocused()
		await page.keyboard.press('ArrowDown')
		await expect(intro).toBeFocused()
		await page.keyboard.press('Escape')
		await expect(guides).toBeFocused()
		done()
	})

	test('composed from the layers: the same landmark, trigger and link as the pre-bound menu', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const nav = page.getByRole('navigation', { name })
			const docs = nav.getByRole('button', { name: 'Docs' })
			await docs.focus()
			await page.keyboard.press('Enter')
			await expect(docs).toHaveAttribute('aria-expanded', 'true')
			await page.keyboard.press('Tab')
			await expect(nav.getByRole('link', { name: 'Start' })).toBeFocused()
			await page.keyboard.press('Escape')
			await expect(docs).toBeFocused()
			await expect(docs).toHaveAttribute('aria-expanded', 'false')
		}
		done()
	})

	test('unmounting removes the bar layers and the viewport', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		await trigger(page, 'Guides').hover()
		await trigger(page, 'Components').hover()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="navigation-menu"]'),
			)
			await switchStory(page, story('open'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="navigation-menu"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="navigation-menu"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="navigation-menu"]'))
			.toBe(0)
		done()
	})
})

// --- the hover surfaces' cost and motion -------------------------------------

/**
 * In the page, before its scripts: counts layout reads (`offsetParent`,
 * `offsetWidth`, `offsetHeight`) on elements matching `selector`, by their
 * text, in `window.__layoutReads`. With `hide`, a stylesheet puts `hide` under
 * `display: none` (removed by `window.__unhide()`).
 */
function countLayoutReads({
	selector,
	hide,
}: {
	selector: string
	hide?: string
}) {
	const w = window as unknown as {
		__layoutReads: Record<string, number>
		__unhide(): void
	}
	w.__layoutReads = {}
	for (const key of ['offsetParent', 'offsetWidth', 'offsetHeight'] as const) {
		const descriptor = Object.getOwnPropertyDescriptor(
			HTMLElement.prototype,
			key,
		)!
		Object.defineProperty(HTMLElement.prototype, key, {
			...descriptor,
			get(this: HTMLElement) {
				if (this.matches(selector)) {
					const name = this.textContent?.trim() ?? ''
					w.__layoutReads[name] = (w.__layoutReads[name] ?? 0) + 1
				}
				return descriptor.get!.call(this)
			},
		})
	}
	const style = document.createElement('style')
	if (hide) style.textContent = `${hide} { display: none !important; }`
	// The init script can run before the document has a root element.
	const mount = new MutationObserver(() => {
		if (!document.documentElement) return
		mount.disconnect()
		document.documentElement.append(style)
	})
	if (document.documentElement) document.documentElement.append(style)
	else mount.observe(document, { childList: true })
	w.__unhide = () => style.remove()
}
const layoutReads = (page: Page) =>
	page.evaluate(
		() =>
			(window as unknown as { __layoutReads: Record<string, number> })
				.__layoutReads,
	)
const frames = (page: Page, count: number) =>
	page.evaluate(
		(n) =>
			new Promise<void>((resolve) => {
				const step = (left: number) =>
					left ? requestAnimationFrame(() => step(left - 1)) : resolve()
				step(n)
			}),
		count,
	)

const BAR = '[data-slot="navigation-menu-list"]'
const HIGHLIGHT = '[data-slot="fluid-hover-highlight"]'
const barHighlight = (page: Page) => page.locator(`${BAR} > ${HIGHLIGHT}`)

/**
 * In the page: every animation the hover highlight starts is paused at its
 * first frame, so a test seeks it (`seekHighlight`) or settles it
 * (`settleHighlight`) instead of racing the clock.
 */
function holdHighlightAnimations(selector: string) {
	const animate = Element.prototype.animate
	Element.prototype.animate = function (this: Element, ...args) {
		const animation = animate.apply(this, args)
		if (this.matches(selector)) animation.pause()
		return animation
	}
}
const seekHighlight = (page: Page, progress: number) =>
	page.evaluate(
		([selector, progress]) => {
			for (const element of document.querySelectorAll(selector))
				for (const animation of element.getAnimations()) {
					const end = Number(animation.effect!.getComputedTiming().endTime)
					animation.currentTime = end * progress
				}
		},
		[`${BAR} > ${HIGHLIGHT}`, progress] as const,
	)
const settleHighlight = (page: Page) =>
	page.evaluate((selector) => {
		for (const element of document.querySelectorAll(selector))
			for (const animation of element.getAnimations()) animation.finish()
	}, `${BAR} > ${HIGHLIGHT}`)
/** The highlight's painted box, relative to the bar, and its opacity. */
const painted = (page: Page) =>
	barHighlight(page).evaluate((n) => {
		const bar = n.parentElement!.getBoundingClientRect()
		const box = n.getBoundingClientRect()
		return {
			x: box.x - bar.x,
			width: box.width,
			opacity: Number(getComputedStyle(n).opacity),
		}
	})
const offsetIn = (page: Page, name: string) =>
	trigger(page, name).evaluate((n) => {
		const bar = n.closest('[data-slot="navigation-menu-list"]')!
		return n.getBoundingClientRect().x - bar.getBoundingClientRect().x
	})

test.describe('NavigationMenu hover surfaces', () => {
	test('a closed keepMounted panel wires no hover and reads no layout until it first opens; then its links light', async ({
		page,
	}) => {
		const links =
			'[data-slot="navigation-menu-content"] [data-slot="navigation-menu-link"]'
		await page.addInitScript(countLayoutReads, { selector: links })
		const done = await open(page, 'keep-mounted')
		// Both panels are in the page, closed, their links in the DOM.
		await expect(page.locator(links)).toHaveCount(9)
		await frames(page, 6)
		expect(await layoutReads(page)).toEqual({})

		await trigger(page, 'Guides').click()
		const link = page.getByRole('link', { name: /Installation/ })
		await expect(link).toBeVisible()
		await link.hover()
		const lit = page.locator(
			`[data-slot="navigation-menu-content"] ${HIGHLIGHT}`,
		)
		await expect(lit).toHaveCount(1)
		await expect
			.poll(() => lit.evaluate((n) => getComputedStyle(n).opacity))
			.toBe('1')
		await expect
			.poll(async () => {
				const a = (await lit.boundingBox())!
				const b = (await link.boundingBox())!
				return [
					Math.round(a.y - b.y) || 0,
					Math.round(a.height - b.height) || 0,
				]
			})
			.toEqual([0, 0])
		// The other panel's links are still not read until it opens.
		const read = Object.keys(await layoutReads(page))
		expect(read.length).toBeGreaterThan(0)
		expect(
			read.filter((name) => /^(Accordion|Avatar|Tabs)/.test(name)),
		).toEqual([])

		// Closed and opened again, the panel's hover still works.
		await page.keyboard.press('Escape')
		await expect(trigger(page, 'Guides')).toHaveAttribute(
			'aria-expanded',
			'false',
		)
		await trigger(page, 'Guides').click()
		await page.getByRole('link', { name: /Theming/ }).hover()
		// The last session's highlight may still be fading out beside it.
		await expect(lit).toHaveCount(1)
		await expect
			.poll(async () => {
				const a = (await lit.boundingBox())!
				const b = (await page
					.getByRole('link', { name: /Theming/ })
					.boundingBox())!
				return Math.round(a.y - b.y) || 0
			})
			.toBe(0)
		done()
	})

	test('a bar under display: none reads one row once, not every row frame after frame; shown, it lights under the pointer', async ({
		page,
	}) => {
		await page.addInitScript(countLayoutReads, {
			selector: `${BAR} > li > *`,
			hide: BAR,
		})
		const done = await open(page, 'default')
		await frames(page, 8)
		// A pass bails on the first row without a box (offsetParent,
		// offsetWidth, offsetHeight) and is not retried while the bar has none:
		// the rows after it are never read (UI SDK's indicator reads the
		// current link, Blog, itself). Every row read three frames over was
		// the cost before.
		expect((await layoutReads(page))['Components']).toBeUndefined()

		await page.evaluate(() =>
			(window as unknown as { __unhide(): void }).__unhide(),
		)
		await trigger(page, 'Components').hover()
		await expect(barHighlight(page)).toHaveCount(1)
		await expect
			.poll(async () => {
				const a = (await barHighlight(page).boundingBox())!
				const b = (await trigger(page, 'Components').boundingBox())!
				return [Math.round(a.x - b.x) || 0, Math.round(a.width - b.width) || 0]
			})
			.toEqual([0, 0])
		done()
	})

	test('the bar highlight springs from where it is painted: a switch, an interruption, an exit and a re-entry', async ({
		page,
	}) => {
		await page.addInitScript(holdHighlightAnimations, `${BAR} > ${HIGHLIGHT}`)
		const done = await open(page, 'default')
		const guides = await offsetIn(page, 'Guides')
		const components = await offsetIn(page, 'Components')

		// A fresh session fades in where it lands.
		await trigger(page, 'Guides').hover()
		await expect(barHighlight(page)).toHaveCount(1)
		expect((await painted(page)).opacity).toBe(0)
		await settleHighlight(page)
		expect((await painted(page)).opacity).toBe(1)
		expect((await painted(page)).x).toBeCloseTo(guides, 0)
		await barHighlight(page).evaluate((n) => ((n as any).__marked = true))

		// A switch starts where the highlight is, and travels on the spring
		// curve (not a jump).
		await trigger(page, 'Components').hover()
		await frames(page, 2)
		expect((await painted(page)).x).toBeCloseTo(guides, 0)
		await seekHighlight(page, 0.25)
		const mid = (await painted(page)).x
		expect(mid).toBeGreaterThan(guides + 1)
		expect(mid).toBeLessThan(components - 1)

		// Interrupted mid-flight, the next move starts from the painted box.
		await trigger(page, 'Guides').hover()
		await frames(page, 2)
		expect((await painted(page)).x).toBeCloseTo(mid, 0)
		await settleHighlight(page)
		expect((await painted(page)).x).toBeCloseTo(guides, 0)
		// One element all along: the session's highlight moved, not a new one.
		expect(
			await barHighlight(page).evaluate((n) => !!(n as any).__marked),
		).toBe(true)

		// Leaving fades it out, and only then removes it.
		await page.mouse.move(5, 300)
		await frames(page, 2)
		await expect(barHighlight(page)).toHaveCount(1)
		await seekHighlight(page, 0.5)
		const fading = (await painted(page)).opacity
		expect(fading).toBeGreaterThan(0)
		expect(fading).toBeLessThan(1)
		await settleHighlight(page)
		await expect(barHighlight(page)).toHaveCount(0)

		// Re-entering is a fresh session: fades in on the row it lands on.
		await trigger(page, 'Components').hover()
		await expect(barHighlight(page)).toHaveCount(1)
		expect(await painted(page)).toMatchObject({ opacity: 0 })
		await settleHighlight(page)
		expect((await painted(page)).opacity).toBe(1)
		expect((await painted(page)).x).toBeCloseTo(components, 0)
		done()
	})

	test('rows re-measured mid-hover: the fading highlight is taken back, from its painted opacity', async ({
		page,
	}) => {
		await page.addInitScript(holdHighlightAnimations, `${BAR} > ${HIGHLIGHT}`)
		const done = await open(page, 'default')
		await trigger(page, 'Guides').hover()
		await expect(barHighlight(page)).toHaveCount(1)
		await settleHighlight(page)
		await barHighlight(page).evaluate((n) => ((n as any).__marked = true))
		// A row joins the bar: the rects are re-read, the highlight fades out
		// meanwhile and the same session takes it back when they land.
		await page.evaluate((bar) => {
			const item = document.createElement('li')
			const link = document.createElement('a')
			link.href = '#late'
			link.textContent = 'Late'
			link.setAttribute('data-slot', 'navigation-menu-link')
			item.append(link)
			document.querySelector(bar)!.append(item)
		}, BAR)
		await frames(page, 3)
		await expect(barHighlight(page)).toHaveCount(1)
		expect(
			await barHighlight(page).evaluate((n) => !!(n as any).__marked),
		).toBe(true)
		await settleHighlight(page)
		expect((await painted(page)).opacity).toBe(1)
		expect((await painted(page)).x).toBeCloseTo(
			await offsetIn(page, 'Guides'),
			0,
		)
		done()
	})

	test('under reduced motion the highlight jumps to the row; only its fade plays', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const done = await open(page, 'default')
		await trigger(page, 'Guides').hover()
		await expect(barHighlight(page)).toHaveCount(1)
		await trigger(page, 'Components').hover()
		const components = await offsetIn(page, 'Components')
		await expect
			.poll(async () => (await painted(page)).x)
			.toBeCloseTo(components, 0)
		const moving = await barHighlight(page).evaluate((n) =>
			n
				.getAnimations()
				.some(
					(a) =>
						a.playState === 'running' &&
						(a.effect as KeyframeEffect)
							.getKeyframes()
							.some((frame) => 'transform' in frame),
				),
		)
		expect(moving).toBe(false)
		done()
	})
})
