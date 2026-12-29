import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Pagination on UI SDK (docs/ui-sdk-migration/components/pagination.md): the
// look, the label fade, Glaze's disabled pager, links and router links, and
// the stories' scenes. Keyboard, focus and ARIA are the conformance contract
// (tests/conformance/pagination.contract.ts). Everything reads what a user or
// assistive technology observes (role, ARIA, focus, computed style, geometry)
// or what the DOM contract lists (data-slot, data-current).

const story = (name: string) => `fluid-pagination--${name}`

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
async function open(
	page: Page,
	name: string,
	globals: Record<string, string> = {},
) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name), globals)
	await page.evaluate(() => document.fonts.ready)
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const nav = (page: Page, name = 'Pagination') =>
	page.getByRole('navigation', { name, exact: true })
const pageButton = (scope: Page | Locator, n: number) =>
	scope.getByRole('button', { name: String(n), exact: true })
const stepButton = (scope: Page | Locator, name: string) =>
	scope.getByRole('button', { name, exact: true })
const current = (scope: Page | Locator) =>
	scope.locator('[aria-current="page"]')

const css = (target: Locator, property: string, pseudo?: string) =>
	target.evaluate(
		(node, [name, element]) =>
			getComputedStyle(node, element ?? null).getPropertyValue(name!),
		[property, pseudo] as const,
	)
const box = async (locator: Locator) => (await locator.boundingBox())!
/** The list's one sliding hover surface (`attachFluidHover`). */
const surface = (pager: Locator) =>
	pager.locator('[data-slot="fluid-hover-highlight"]').last()
/** Whether the surface has settled on `cell`'s box (to the pixel). */
const surfaceOver = async (pager: Locator, cell: Locator) => {
	if ((await surface(pager).count()) === 0) return false
	const [a, b] = [await box(surface(pager)), await box(cell)]
	return (
		Math.abs(a.x - b.x) < 1 &&
		Math.abs(a.y - b.y) < 1 &&
		Math.abs(a.width - b.width) < 1 &&
		Math.abs(a.height - b.height) < 1
	)
}
/** The product of the element's and its ancestors' opacity. */
const shownOpacity = (target: Locator) =>
	target.evaluate((node) => {
		let o = 1
		for (let n: Element | null = node; n; n = n.parentElement)
			o *= Number(getComputedStyle(n).opacity)
		return Math.round(o * 1000) / 1000
	})
/** The painted color of one CSS pixel, as `rgb(r, g, b)`. */
async function pixel(page: Page, x: number, y: number) {
	const png = await page.screenshot({
		clip: { x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 },
		scale: 'css',
	})
	return page.evaluate(async (data) => {
		const image = await createImageBitmap(
			await (await fetch(`data:image/png;base64,${data}`)).blob(),
		)
		const context = new OffscreenCanvas(1, 1).getContext('2d')!
		context.drawImage(image, 0, 0)
		const [r, g, b] = context.getImageData(0, 0, 1, 1).data
		return `rgb(${r}, ${g}, ${b})`
	}, png.toString('base64'))
}
const label = (link: Locator) => link.locator('span:not([aria-hidden])')
const transparent = 'rgba(0, 0, 0, 0)'

/** A value of the generated `motion` group, in ms. */
function tokenMs(key: string) {
	const source = readFileSync(
		new URL('../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const match = new RegExp(`\\b${key}: '([\\d.]+)(ms)?'`).exec(source)
	if (!match) throw new Error(`motion.${key} not found in tokens.stylex.ts`)
	return match[2] ? Number(match[1]) : Number(match[1]) * 1000
}

test.describe('look', () => {
	test('square page cells on the control height, edge to edge; steps 4px apart from the pages', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const pager = nav(page)
		const links = await pager.locator('[data-slot="pagination-link"]').all()
		expect(links.length).toBe(6)
		const control = (await box(stepButton(pager, 'Next page'))).height
		const cells = await Promise.all(links.map(box))
		for (const cell of cells) {
			expect(cell.height).toBe(control)
			expect(cell.width).toBe(control)
		}
		// Pages and the gap sit edge to edge, each a cell wide.
		const gap = await box(pager.locator('[data-slot="pagination-ellipsis"]'))
		expect(gap.width).toBe(control)
		expect(cells[1]!.x).toBeCloseTo(cells[0]!.x + control, 1)
		expect(gap.x).toBeCloseTo(cells[4]!.x + control, 1)
		expect(cells[5]!.x).toBeCloseTo(gap.x + control, 1)
		const previous = await box(stepButton(pager, 'Previous page'))
		const next = await box(stepButton(pager, 'Next page'))
		expect(cells[0]!.x - (previous.x + previous.width)).toBeCloseTo(4, 1)
		expect(next.x - (cells[5]!.x + control)).toBeCloseTo(4, 1)
		done()
	})

	test('the current page sits on the active tint in semibold, and its cell does not widen', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const pager = nav(page)
		const four = pageButton(pager, 4)
		const five = pageButton(pager, 5)
		await expect(current(pager)).toHaveText('4')
		const tint = await css(four, 'background-color')
		expect(tint).not.toBe(transparent)
		expect(await css(five, 'background-color')).toBe(transparent)
		// Semibold is the hidden copy's weight; the rest are lighter and muted.
		const bold = await css(
			four.locator('[aria-hidden]'),
			'font-variation-settings',
		)
		expect(await css(label(four), 'font-variation-settings')).toBe(bold)
		expect(await css(label(five), 'font-variation-settings')).not.toBe(bold)
		expect(await css(label(four), 'color')).not.toBe(
			await css(label(five), 'color'),
		)
		// The link's text is its number once (the copy is generated content).
		await expect(five).toHaveText('5')
		const before = (await box(five)).width
		await five.click()
		await expect(current(pager)).toHaveText('5')
		await expect.poll(() => css(five, 'background-color')).toBe(tint)
		expect((await box(five)).width).toBe(before)
		expect(await css(four, 'background-color')).toBe(transparent)
		done()
	})

	test('the hidden copy holds the semibold width, so the cell keeps its width when its page becomes current', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const pager = nav(page)
		const ten = pageButton(pager, 10)
		const width = (target: Locator) =>
			target.evaluate((node) => node.getBoundingClientRect().width)
		const reserved = await width(ten.locator('[aria-hidden]'))
		const cell = (await box(ten)).width
		await ten.click()
		await expect(current(pager)).toHaveText('10')
		await expect
			.poll(() => ten.evaluate((node) => node.getAnimations().length))
			.toBe(0)
		// The copy is exactly as wide as the current (semibold) label.
		expect(await width(label(ten))).toBeCloseTo(reserved, 2)
		expect((await box(ten)).width).toBe(cell)
		done()
	})

	test('the gap is a muted dots glyph, hidden from assistive technology and out of the tab order', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const pager = nav(page)
		const gap = pager.locator('li').nth(6)
		await expect(gap.locator('svg')).toBeVisible()
		// Nothing in the entry reaches the accessibility tree.
		expect(
			await gap.evaluate((li) =>
				[...li.querySelectorAll('*')].every(
					(n) => n.closest('[aria-hidden="true"]') !== null,
				),
			),
		).toBe(true)
		await expect(gap).toHaveText('')
		expect(await css(gap.locator('svg'), 'color')).toBe(
			await css(label(pageButton(pager, 5)), 'color'),
		)
		await pageButton(pager, 5).focus()
		await page.keyboard.press('Tab')
		await expect(pageButton(pager, 10)).toBeFocused()
		done()
	})

	test('a hovered page lights the one hover surface under it and the foreground ink', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const pager = nav(page)
		const five = pageButton(pager, 5)
		const three = pageButton(pager, 3)
		const tint = await css(pageButton(pager, 4), 'background-color')
		const ink = await css(label(pageButton(pager, 4)), 'color')
		await five.hover()
		await expect.poll(() => css(label(five), 'color')).toBe(ink)
		// The cell draws no fill of its own: the list's one surface sits under it.
		expect(await css(five, 'background-color')).toBe(transparent)
		await expect.poll(() => surfaceOver(pager, five)).toBe(true)
		const fill = await css(surface(pager), 'background-color')
		expect(fill).not.toBe(transparent)
		expect(fill).not.toBe(tint)
		// The same surface slides to the next page (one element, not a new one).
		const before = await surface(pager).elementHandle()
		await three.hover()
		await expect.poll(() => surfaceOver(pager, three)).toBe(true)
		expect(
			await surface(pager).evaluate((el, prior) => el === prior, before),
		).toBe(true)
		// The current page keeps its tint under the pointer.
		await pageButton(pager, 4).hover()
		expect(await css(pageButton(pager, 4), 'background-color')).toBe(tint)
		done()
	})

	for (const theme of ['light', 'dark'])
		test(`keyboard focus moves the hover surface to the page and draws a 1px ring 2px outside the cell; a click draws none (${theme})`, async ({
			page,
		}) => {
			const done = await open(page, 'default', { theme })
			const pager = nav(page)
			const three = pageButton(pager, 3)
			const four = pageButton(pager, 4)
			const tint = await css(four, 'background-color')
			const ink = await css(label(four), 'color')
			// A click pages to 3 and draws no ring.
			await three.click()
			await expect(three).toBeFocused()
			await expect(current(pager)).toHaveText('3')
			expect(await css(three, 'outline-width')).toBe('0px')
			await page.mouse.move(0, 0)
			// Another page: the surface under it, foreground ink, the ring.
			await page.keyboard.press('Tab')
			await expect(four).toBeFocused()
			await expect.poll(() => css(label(four), 'color')).toBe(ink)
			await expect.poll(() => surfaceOver(pager, four)).toBe(true)
			expect(await css(four, 'background-color')).toBe(transparent)
			expect(await shownOpacity(four)).toBe(1)
			expect(await css(four, 'outline-style')).toBe('solid')
			expect(await css(four, 'outline-width')).toBe('1px')
			expect(await css(four, 'outline-offset')).toBe('1px')
			const ring = await css(four, 'outline-color')
			expect(ring).not.toBe(transparent)
			// The current page: its tint over the surface, the ring.
			await page.keyboard.press('Shift+Tab')
			await expect(three).toBeFocused()
			expect(await css(three, 'background-color')).toBe(tint)
			await expect.poll(() => surfaceOver(pager, three)).toBe(true)
			expect(await css(three, 'outline-width')).toBe('1px')
			expect(await css(three, 'outline-color')).toBe(ring)
			// The ring reaches over the next page's tint and paints above it, as
			// the old ring layer did: its pixel at the edge is the ring color.
			const two = pageButton(pager, 2)
			await page.keyboard.press('Shift+Tab')
			await expect(two).toBeFocused()
			const edge = await box(two)
			expect(
				await pixel(page, edge.x + edge.width + 1, edge.y + edge.height / 2),
			).toBe(ring)
			done()
		})

	test('the label fades to its ink in 80ms: motion.colorFade, lasting its token time', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const five = pageButton(nav(page), 5)
		const fadeMs = tokenMs('colorFade')
		expect(fadeMs).toBe(80)
		const fade = `${fadeMs / 1000}s`
		expect(await css(five, 'transition-property')).toBe(
			'color, font-variation-settings',
		)
		expect(await css(five, 'transition-duration')).toBe(fade)
		expect(
			(await css(five, 'transition-delay'))
				.split(', ')
				.every((d) => d === '0s'),
		).toBe(true)
		const frameMs = await page.evaluate(
			() =>
				new Promise<number>((resolve) => {
					const t: number[] = []
					const tick = (now: number) => {
						t.push(now)
						if (t.length < 11) requestAnimationFrame(tick)
						else resolve((t[10]! - t[0]!) / 10)
					}
					requestAnimationFrame(tick)
				}),
		)
		await five.evaluate((node) => {
			const w = window as unknown as { __fade: Record<string, number> }
			w.__fade = {}
			for (const type of ['transitionrun', 'transitionstart', 'transitionend'])
				node.addEventListener(type, (event) => {
					if ((event as TransitionEvent).propertyName === 'color')
						w.__fade[type] ??= performance.now()
				})
		})
		await five.hover()
		await expect
			.poll(() =>
				page.evaluate(
					() =>
						(window as unknown as { __fade: Record<string, number> }).__fade
							.transitionend ?? 0,
				),
			)
			.toBeGreaterThan(0)
		const times = await page.evaluate(
			() => (window as unknown as { __fade: Record<string, number> }).__fade,
		)
		const tolerance = 3 * frameMs
		expect(times.transitionstart! - times.transitionrun!).toBeLessThanOrEqual(
			tolerance,
		)
		const settled = times.transitionend! - times.transitionrun!
		expect(settled).toBeGreaterThan(fadeMs / 2)
		expect(settled).toBeLessThanOrEqual(fadeMs + tolerance)
		done()
	})

	test('size="compact" pins the cells to the compact control height', async ({
		page,
	}) => {
		const done = await open(page, 'compact-size')
		const compact = (await box(pageButton(nav(page), 5))).height
		await openStory(page, story('default'))
		const standard = (await box(pageButton(nav(page), 5))).height
		expect(compact).toBeLessThan(standard)
		done()
	})
})

test.describe('states', () => {
	test('at the first page, First and Previous dim and ignore presses', async ({
		page,
	}) => {
		const done = await open(page, 'boundaries')
		const pager = nav(page)
		for (const name of ['First page', 'Previous page']) {
			const button = stepButton(pager, name)
			expect(await shownOpacity(button)).toBe(0.5)
			// `aria-disabled` keeps the pointer (a tooltip on it opens:
			// stylex/button); UI SDK ignores the press.
			await expect(button).toHaveAttribute('aria-disabled', 'true')
		}
		expect(await shownOpacity(stepButton(pager, 'Next page'))).toBe(1)
		// A press that reaches it anyway does nothing.
		await stepButton(pager, 'Previous page').click({ force: true })
		await expect(current(pager)).toHaveText('1')
		done()
	})

	test('a disabled pager dims, takes no pointer input and its pages and steps do nothing', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const pager = nav(page)
		expect(await css(pager, 'opacity')).toBe('0.5')
		expect(await css(pager, 'pointer-events')).toBe('none')
		// FF Button's convention on each label and step as well (0.5 × 0.5);
		// the current tint stays at the pager's 50%.
		expect(await shownOpacity(label(pageButton(pager, 5)))).toBe(0.25)
		expect(await shownOpacity(label(current(pager)))).toBe(0.25)
		expect(await shownOpacity(current(pager))).toBe(0.5)
		expect(await css(current(pager), 'background-color')).not.toBe(transparent)
		expect(await shownOpacity(stepButton(pager, 'Next page'))).toBe(0.25)
		// UI SDK's `disabled`: every page and step says it is disabled, like a
		// step at its end, and the root carries `data-disabled`.
		await expect(pager).toHaveAttribute('data-disabled', '')
		for (const button of await pager.getByRole('button').all())
			await expect(button).toHaveAttribute('aria-disabled', 'true')
		// A press that reaches one anyway (pointer events lifted, as a script or
		// assistive technology would) does nothing; nor does the keyboard.
		await pager.evaluate((n) => {
			n.style.pointerEvents = 'auto'
		})
		await pageButton(pager, 5).click({ force: true })
		await expect(current(pager)).toHaveText('4')
		await pageButton(pager, 5).focus()
		await page.keyboard.press('Enter')
		await expect(current(pager)).toHaveText('4')
		done()
	})

	test('text labels sit beside the chevrons and name the steps', async ({
		page,
	}) => {
		const done = await open(page, 'labels')
		const pager = nav(page)
		const previous = stepButton(pager, 'Previous')
		const next = stepButton(pager, 'Next')
		await expect(previous).toHaveText('Previous')
		await expect(next).toHaveText('Next')
		// The glyph leads Previous and trails Next.
		const glyphX = (step: Locator) =>
			step.locator('svg').evaluate((n) => n.getBoundingClientRect().x)
		const textX = (step: Locator) =>
			step.evaluate((n) => {
				const range = document.createRange()
				range.selectNodeContents(n)
				const rects = [...range.getClientRects()].filter((r) => r.width > 20)
				return rects[0]!.x
			})
		expect(await glyphX(previous)).toBeLessThan(await textX(previous))
		expect(await glyphX(next)).toBeGreaterThan(await textX(next))
		await next.click()
		await expect(current(pager)).toHaveText('3')
		done()
	})

	test('a compact pager shows the page as muted text', async ({ page }) => {
		const done = await open(page, 'compact')
		const pager = nav(page)
		const text = pager.getByText('Page 3 of 12', { exact: true })
		await expect(text).toBeVisible()
		expect(await css(text, 'color')).not.toBe(await css(pager, 'color'))
		await stepButton(pager, 'Next page').click()
		await expect(pager.getByText('Page 4 of 12', { exact: true })).toBeVisible()
		done()
	})
})

test('controlled pagination slices a table and constrains data changes without duplicate callbacks', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, story('with-table'))
	const done = () => expect(errors).toEqual([])
	const pager = nav(page)
	await expect(stepButton(pager, 'Previous page')).toBeDisabled()
	await expect(page.getByText('Project 01', { exact: true })).toBeVisible()
	await stepButton(pager, 'Next page').click()
	await expect(page.getByText('Project 06', { exact: true })).toBeVisible()
	await expect(current(pager)).toHaveText('2')
	await expect(page.locator('[data-readout="changes"]')).toHaveText('1')
	await stepButton(pager, 'Last page').click()
	await expect(page.getByText('Project 96', { exact: true })).toBeVisible()
	await expect(stepButton(pager, 'Next page')).toBeDisabled()
	await page.getByLabel('Rows per page', { exact: true }).selectOption('25')
	await expect(page.getByLabel('Page status')).toContainText('Page 4 of 4')
	await page.getByLabel('Results', { exact: true }).selectOption('3')
	await expect(page.getByLabel('Page status')).toContainText('Page 1 of 1')
	await expect(stepButton(pager, 'Next page')).toBeDisabled()
	await page.getByLabel('Results', { exact: true }).selectOption('0')
	await expect(page.getByText('No projects match your filters.')).toBeVisible()
	await expect(stepButton(pager, 'Previous page')).toBeDisabled()
	await expect(stepButton(pager, 'Next page')).toBeDisabled()
	await page.getByLabel('Results', { exact: true }).selectOption('96')
	await page.getByLabel('Rows per page', { exact: true }).selectOption('5')
	await expect(
		pager.locator('[data-slot="pagination-ellipsis"]'),
	).not.toHaveCount(0)
	await stepButton(pager, 'Next page').focus()
	await page.keyboard.press('Enter')
	await expect(page.getByLabel('Page status')).toContainText('Page 2 of 20')
	done()
})

test('a controller pages it from outside; onPageChange mirrors the page', async ({
	page,
}) => {
	const done = await open(page, 'controller')
	await expect(page.locator('[data-readout="pagination"]')).toHaveText('1')
	await page.getByRole('button', { name: 'Go to page 7' }).click()
	await expect(page.locator('[data-readout="pagination"]')).toHaveText('7')
	await expect(current(nav(page))).toHaveText('7')
	done()
})

test.describe('links', () => {
	test('getHref: pages are links, a click follows the URL and the route moves the current page', async ({
		page,
	}) => {
		const done = await open(page, 'links')
		const pager = nav(page)
		const three = pager.getByRole('link', { name: '3', exact: true })
		await expect(three).toHaveAttribute('href', '#/page/3')
		await three.click()
		expect(await page.evaluate(() => location.hash)).toBe('#/page/3')
		await expect(current(pager)).toHaveText('3')
		await expect(page.locator('[data-readout="route"]')).toHaveText('3')
		// A link draws no underline, even where its surroundings do (Glaze's
		// reset makes links inherit theirs).
		await three.evaluate((n) => {
			n.parentElement!.style.textDecoration = 'underline'
		})
		expect(await css(three, 'text-decoration-line')).toBe('none')
		done()
	})

	test('a router link pages without a document load', async ({ page }) => {
		const done = await open(page, 'links-router')
		await page.evaluate(() => {
			;(window as unknown as { marker: string }).marker = 'same-document'
		})
		const pager = nav(page)
		await pager.getByRole('link', { name: '2', exact: true }).click()
		await expect(current(pager)).toHaveText('2')
		expect(await page.evaluate(() => location.hash)).toBe('#/page/2')
		await pager.getByRole('link', { name: 'Next page', exact: true }).click()
		await expect(current(pager)).toHaveText('3')
		expect(
			await page.evaluate(
				() => (window as unknown as { marker: string }).marker,
			),
		).toBe('same-document')
		done()
	})

	test('a router link leaves modified and non-primary clicks to the browser: the page stays', async ({
		page,
		context,
	}) => {
		const done = await open(page, 'links-router')
		const pager = nav(page)
		await pager.getByRole('link', { name: '2', exact: true }).click()
		await expect(current(pager)).toHaveText('2')
		const hash = () => page.evaluate(() => location.hash)
		context.on('page', (opened) => void opened.close())
		const four = pager.getByRole('link', { name: '4', exact: true })
		const clicks: Parameters<Locator['click']>[0][] = [
			// Which modifier opens a link elsewhere is the platform's: Meta on
			// macOS, Control on Linux and Windows.
			{ modifiers: ['ControlOrMeta'] },
			{ modifiers: ['Shift'] },
			{ button: 'middle' },
		]
		for (const options of clicks) {
			await four.click(options)
			await page.evaluate(
				() =>
					new Promise((done) => requestAnimationFrame(() => setTimeout(done))),
			)
			expect(await hash(), JSON.stringify(options)).toBe('#/page/2')
			await expect(current(pager)).toHaveText('2')
		}
		await page.keyboard.press('Escape')
		await four.click()
		await expect(current(pager)).toHaveText('4')
		expect(await hash()).toBe('#/page/4')
		done()
	})

	test('a disabled pager of router links: no click, modified click or middle click pages or navigates', async ({
		page,
		context,
	}) => {
		const done = await open(page, 'links-router-disabled')
		const pager = nav(page)
		const start = page.url()
		let opened = 0
		context.on('page', (other) => {
			opened++
			void other.close()
		})
		// Pointer input never reaches it; lift that, as a press that gets through
		// anyway (a script, assistive technology) would.
		await pager.evaluate((n) => {
			n.style.pointerEvents = 'auto'
		})
		const four = pager.getByRole('link', { name: '4', exact: true })
		await expect(four).toHaveAttribute('aria-disabled', 'true')
		// UI SDK's `disabled` takes a link's href away, as at a step's end.
		await expect(four).not.toHaveAttribute('href')
		const box4 = (await four.boundingBox())!
		expect(
			await page.evaluate(
				([x, y]) =>
					document.elementFromPoint(x!, y!)?.closest('a')?.textContent,
				[box4.x + box4.width / 2, box4.y + box4.height / 2],
			),
		).toBe('4')
		const clicks: Parameters<Locator['click']>[0][] = [
			{},
			{ modifiers: ['ControlOrMeta'] },
			{ modifiers: ['Shift'] },
			{ button: 'middle' },
		]
		for (const options of clicks) {
			// A tab the browser opens arrives a few frames late: wait for one.
			const tab = context
				.waitForEvent('page', { timeout: 1000 })
				.catch(() => null)
			// Forced: Playwright waits for an aria-disabled element to enable.
			// With pointer events lifted, the click lands on the link itself.
			await four.click({ ...options, force: true })
			expect(await tab, JSON.stringify(options)).toBeNull()
			expect(page.url(), JSON.stringify(options)).toBe(start)
			expect(opened, JSON.stringify(options)).toBe(0)
			await expect(current(pager)).toHaveText('1')
			await expect(page.locator('[data-readout="route"]')).toHaveText('1')
		}
		await page.keyboard.press('Escape')
		done()
	})
})

test('every accessible name is localised through aria-label on its part (was translations)', async ({
	page,
}) => {
	const done = await open(page, 'localized')
	const pager = nav(page, 'Paginación')
	await expect(pager).toBeVisible()
	const steps = [
		'Primera página',
		'Página anterior',
		'Página siguiente',
		'Última página',
	]
	for (const name of steps) await expect(stepButton(pager, name)).toHaveCount(1)
	const pages = await pager.locator('[data-slot="pagination-link"]').all()
	expect(pages.length).toBeGreaterThan(0)
	for (const link of pages)
		await expect(link).toHaveAccessibleName(
			`Página ${await label(link).textContent()}`,
		)
	await expect(current(pager)).toHaveAccessibleName('Página 4')
	// No default name is left.
	await expect(
		page.getByRole('navigation', { name: 'Pagination' }),
	).toHaveCount(0)
	await expect(pager.getByRole('button', { name: /page|^\d+$/i })).toHaveCount(
		0,
	)
	// A localised step still steps.
	await stepButton(pager, 'Página siguiente').click()
	await expect(current(pager)).toHaveAccessibleName('Página 5')
	done()
})

test('right to left: the steps run from the right and their glyphs point the way the line reads', async ({
	page,
}) => {
	const done = await open(page, 'rtl')
	const pager = nav(page)
	const previous = stepButton(pager, 'Previous page')
	const next = stepButton(pager, 'Next page')
	expect((await box(previous)).x).toBeGreaterThan((await box(next)).x)
	const mirrored = (step: Locator) =>
		step.locator('svg').evaluate((n) => getComputedStyle(n).transform)
	expect(await mirrored(previous)).toBe('matrix(-1, 0, 0, 1, 0, 0)')
	expect(await mirrored(stepButton(pager, 'Last page'))).toBe(
		'matrix(-1, 0, 0, 1, 0, 0)',
	)
	await openStory(page, story('default'))
	expect(await mirrored(stepButton(nav(page), 'Previous page'))).toBe('none')
	done()
})

test('native attributes, handlers and style land on each part', async ({
	page,
}) => {
	const done = await open(page, 'native-props')
	const pager = nav(page, 'Results pages')
	await expect(pager).toHaveAttribute('id', 'results-pages')
	await expect(pager).toHaveAttribute('data-probe', 'root')
	expect(await css(pager, 'margin-inline-start')).toBe('4px')
	// Glaze's look survives the app's style.
	expect(await css(pager, 'font-family')).toContain('Inter')
	await expect(pager.locator('ul')).toHaveAttribute('data-probe', 'list')
	await expect(pager.locator('li').first()).toHaveAttribute(
		'data-probe',
		'item',
	)
	await expect(stepButton(pager, 'Earlier results')).toHaveAttribute(
		'data-probe',
		'previous',
	)
	await expect(stepButton(pager, 'Next page')).toHaveAttribute(
		'title',
		'Later results',
	)
	const two = pageButton(pager, 2)
	await expect(two).toHaveAttribute('data-probe', 'link-2')
	await two.focus()
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="keys"]')).toHaveText('2:Enter')
	await expect(current(pager)).toHaveText('2')
	done()
})

test.describe('forced colors', () => {
	test.use({ forcedColors: 'active' })

	test('the current page is Highlight, the ring Highlight', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const pager = nav(page)
		const system = (color: string) =>
			page.evaluate((c) => {
				const probe = document.createElement('div')
				probe.style.cssText = `forced-color-adjust: none; background: ${c}; color: ${c}`
				document.body.append(probe)
				const value = getComputedStyle(probe).backgroundColor
				probe.remove()
				return value
			}, color)
		const four = pageButton(pager, 4)
		expect(await css(four, 'background-color')).toBe(await system('Highlight'))
		expect(await css(four, 'color')).toBe(await system('HighlightText'))
		await pageButton(pager, 3).focus()
		await page.keyboard.press('Shift+Tab')
		await page.keyboard.press('Tab')
		expect(await css(pageButton(pager, 3), 'outline-color')).toBe(
			await system('Highlight'),
		)
		done()
	})
})

test.describe('leaks', () => {
	test('unmounting the pager leaves no element behind', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		for (let round = 0; round < 6; round++) {
			await pageButton(nav(page), 5).click()
			await pageButton(nav(page), 6).hover()
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="pagination"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="pagination"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="pagination"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="pagination"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees a pager something still holds', async ({
		page,
	}) => {
		await openStory(page, story('default'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="pagination-list"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="pagination-list"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot="pagination-list"]'))
			.toBe(1)
	})
})

test.describe('composed from the layers', () => {
	test('the same landmark, pages, current page, steps and keys as the pre-bound pager', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const pager = nav(page, name)
			await expect(current(pager)).toHaveText('1')
			const previous = stepButton(pager, 'Previous page')
			const next = stepButton(pager, 'Next page')
			await expect(previous).toBeDisabled()
			await expect(next).toBeEnabled()
			await expect(
				pager.locator('[data-slot="pagination-ellipsis"]'),
			).toHaveCount(1)
			await pageButton(pager, 2).click()
			await expect(current(pager)).toHaveText('2')
			await expect(pageButton(pager, 2)).toHaveAttribute('aria-current', 'page')
			await next.focus()
			await page.keyboard.press('Enter')
			await expect(current(pager)).toHaveText('3')
			await previous.click()
			await expect(current(pager)).toHaveText('2')
			// The cell keeps its width when its page becomes current.
			expect((await box(pageButton(pager, 3))).width).toBe(
				(await box(pageButton(pager, 2))).width,
			)
		}
		done()
	})
})
