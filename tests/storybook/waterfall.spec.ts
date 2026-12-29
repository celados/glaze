import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// The Waterfall on UI SDK (docs/ui-sdk-migration/components/waterfall.md): what
// a user and assistive technology observe, against UI SDK's contract.

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-waterfall--${id}`)
	return errors
}

const row = (page: Page, name: string) =>
	page.getByRole('row', { name, exact: false }).filter({
		has: page.getByRole('rowheader', { name, exact: true }),
	})
const settled = (page: Page) =>
	page.waitForFunction(() => document.getAnimations().length === 0)

test('semantics: a treegrid with levels, expansion and the selected span', async ({
	page,
}) => {
	const errors = await open(page, 'selected')
	await expect(
		page.getByRole('treegrid', { name: 'Checkout trace' }),
	).toBeVisible()
	await expect(row(page, 'POST /checkout')).toHaveAttribute('aria-level', '1')
	await expect(row(page, 'POST /checkout')).toHaveAttribute(
		'aria-expanded',
		'true',
	)
	await expect(row(page, 'cart.load')).toHaveAttribute('aria-level', '2')
	await expect(row(page, 'db.query carts')).toHaveAttribute('aria-level', '3')
	await expect(row(page, 'gateway.capture')).toHaveAttribute(
		'aria-selected',
		'true',
	)
	// A leaf has no expanded state.
	expect(
		await row(page, 'auth.verify').getAttribute('aria-expanded'),
	).toBeNull()
	await expect(page.getByRole('columnheader', { name: 'Span' })).toBeVisible()
	expect(errors).toEqual([])
})

test('collapsed: only the top span shows; keyboard Right opens it and enters its cells', async ({
	page,
}) => {
	const errors = await open(page, 'collapsed')
	await expect(row(page, 'POST /checkout')).toHaveAttribute(
		'aria-expanded',
		'false',
	)
	await expect(
		page.getByRole('rowheader', { name: 'auth.verify' }),
	).toHaveCount(0)
	await row(page, 'POST /checkout').focus()
	await expect(row(page, 'POST /checkout')).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(row(page, 'POST /checkout')).toHaveAttribute(
		'aria-expanded',
		'true',
	)
	await expect(row(page, 'auth.verify')).toBeVisible()
	await page.keyboard.press('ArrowDown')
	await expect(row(page, 'auth.verify')).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(row(page, 'cart.load')).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(row(page, 'cart.load')).toHaveAttribute('aria-expanded', 'true')
	await page.keyboard.press('ArrowLeft')
	await expect(row(page, 'cart.load')).toHaveAttribute('aria-expanded', 'false')
	await page.keyboard.press('ArrowLeft')
	await expect(row(page, 'POST /checkout')).toBeFocused()
	await page.keyboard.press('ArrowLeft')
	await expect(row(page, 'POST /checkout')).toHaveAttribute(
		'aria-expanded',
		'false',
	)
	expect(errors).toEqual([])
})

test('enter selects a row, reported once with its reason', async ({ page }) => {
	const errors = await open(page, 'reasons')
	const log = page.locator('[data-readout="log"]')
	await page.keyboard.press('Tab')
	await page.keyboard.press('ArrowDown')
	await expect(row(page, 'auth.verify')).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(log).toHaveText('value:auth:item-press')
	await expect(row(page, 'auth.verify')).toHaveAttribute(
		'aria-selected',
		'true',
	)
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowRight')
	await expect(log).toHaveText(
		'value:auth:item-press | expanded:checkout+cart:list-navigation',
	)
	// A click on the indicator expands without selecting.
	await page
		.getByRole('rowheader', { name: 'payments.charge' })
		.locator('[data-slot="waterfall-indicator"]')
		.click()
	await expect(log).toContainText(
		'expanded:checkout+cart+payment:trigger-press',
	)
	expect(await page.locator('[data-readout="log"]').innerText()).not.toContain(
		'value:payment',
	)
	expect(errors).toEqual([])
})

test('a press on a row selects it; the details output follows', async ({
	page,
}) => {
	const errors = await open(page, 'network')
	await page.getByRole('rowheader', { name: 'app.js' }).click()
	await expect(page.locator('[data-readout="value"]')).toHaveText('script')
	await expect(row(page, 'app.js')).toHaveAttribute('aria-selected', 'true')
	expect(errors).toEqual([])
})

test('columns, marks and bar labels: cells in the grid, a named bar, a hidden axis', async ({
	page,
}) => {
	const errors = await open(page, 'network')
	await expect(page.getByRole('columnheader', { name: 'Size' })).toBeVisible()
	await expect(
		page.getByRole('columnheader', { name: 'Timeline' }),
	).toBeVisible()
	await expect(
		row(page, 'app.js').getByRole('gridcell', { name: '212 kB', exact: true }),
	).toBeVisible()
	const bar = row(page, 'app.js').locator('[data-slot="waterfall-bar"]')
	await expect(bar).toHaveAccessibleName(
		'212 kB, starts at 192 ms, takes 410 ms',
	)
	// The axis is for the eye: hidden from assistive technology.
	await expect(page.locator('[data-slot="waterfall-axis"]')).toHaveAttribute(
		'aria-hidden',
		'true',
	)
	await expect(page.getByText('DOMContentLoaded')).toBeVisible()
	// Keyboard: Right enters the cells, the bar takes focus.
	await page.keyboard.press('Tab')
	await page.keyboard.press('ArrowRight')
	await page.keyboard.press('ArrowRight')
	await page.keyboard.press('ArrowRight')
	await expect(
		row(page, '/').locator('[data-slot="waterfall-bar"]'),
	).toBeFocused()
	expect(errors).toEqual([])
})

test('the look: the bar is a 6px pill placed by the span; a selected row is foreground; ticks and the mark are lines', async ({
	page,
}) => {
	const errors = await open(page, 'network')
	const pill = (name: string) =>
		row(page, name).locator('[data-slot="waterfall-bar"] > span')
	const bar = row(page, 'app.js').locator('[data-slot="waterfall-bar"]')
	const [box, track] = await Promise.all([
		pill('app.js').boundingBox(),
		bar.boundingBox(),
	])
	expect(box!.height).toBe(6)
	// 192ms of 1010ms.
	expect((box!.x - track!.x) / track!.width).toBeCloseTo(192 / 1010, 1)
	const fill = (name: string) =>
		pill(name).evaluate((n) => getComputedStyle(n).backgroundColor)
	const rest = await fill('app.js')
	await page.getByRole('rowheader', { name: 'app.js' }).click()
	await expect.poll(() => fill('app.js')).not.toBe(rest)
	// A tick line and the mark's dashed line cross the rows.
	const line = page.locator('[data-slot="waterfall-tick"] > span').first()
	await expect(line).toHaveCSS('width', '1px')
	expect(
		await line.evaluate((n) => (n as HTMLElement).offsetHeight),
	).toBeGreaterThanOrEqual(6 * 30)
	await expect(
		page.locator('[data-slot="waterfall-mark"] > span').first(),
	).toHaveCSS('border-inline-start-style', 'dashed')
	expect(errors).toEqual([])
})

test('compact: the name column uses its track and long tick labels stay apart', async ({
	page,
}) => {
	await open(page, 'compact')
	await expect(page.getByRole('columnheader', { name: 'Name' })).toHaveCSS(
		'width',
		'112px',
	)
	const labels = page.locator(
		'[data-slot="waterfall-tick"] > span:last-child:visible',
	)
	await expect(labels.first()).toBeVisible()
	await expect
		.poll(() =>
			labels.evaluateAll((nodes) => {
				const boxes = nodes
					.map((node) => node.getBoundingClientRect())
					.sort((a, b) => a.left - b.left)
				return boxes.every(
					(box, i) => i === 0 || boxes[i - 1]!.right <= box.left,
				)
			}),
		)
		.toBe(true)
})

test('ticks: a narrow axis shows fewer, and no two labels overlap', async ({
	page,
}) => {
	const errors = await open(page, 'network')
	const labels = () =>
		page
			.locator('[data-slot="waterfall-tick"] > span:last-child')
			.evaluateAll((nodes) =>
				nodes.map((node) => {
					const box = node.getBoundingClientRect()
					return { left: box.left, right: box.right }
				}),
			)
	const apart = (boxes: { left: number; right: number }[]) =>
		[...boxes]
			.sort((a, b) => a.left - b.left)
			.every((box, i, all) => i === 0 || all[i - 1]!.right <= box.left)
	const wide = (await labels()).length
	const grid = page.getByRole('treegrid')
	for (const width of [600, 520, 440, 380]) {
		await grid.evaluate((node, px) => {
			;(node as HTMLElement).style.width = `${px}px`
		}, width)
		await expect.poll(async () => apart(await labels())).toBe(true)
	}
	expect((await labels()).length).toBeLessThan(wide)
	expect((await labels()).length).toBeGreaterThanOrEqual(2)
	// Wide again: the ticks come back.
	await grid.evaluate((node) => {
		;(node as HTMLElement).style.width = ''
	})
	await expect.poll(async () => (await labels()).length).toBe(wide)
	expect(errors).toEqual([])
})

test('hover: the sliding highlight lights the row under the pointer; the chosen row fills itself', async ({
	page,
}) => {
	const errors = await open(page, 'network')
	const highlight = page.locator('[data-slot="fluid-hover-highlight"]')
	await row(page, 'app.css').hover()
	await expect(highlight).toBeVisible()
	const box = (name: string) => row(page, name).boundingBox()
	await expect
		.poll(async () =>
			Math.abs((await highlight.boundingBox())!.y - (await box('app.css'))!.y),
		)
		.toBeLessThan(2)
	await row(page, 'app.js').hover()
	await expect
		.poll(async () =>
			Math.abs((await highlight.boundingBox())!.y - (await box('app.js'))!.y),
		)
		.toBeLessThan(2)
	// The row itself has no hover fill: the highlight is the hover.
	await expect(row(page, 'app.js')).toHaveCSS(
		'background-color',
		'rgba(0, 0, 0, 0)',
	)
	await row(page, 'app.js').click()
	await expect(row(page, 'app.js')).not.toHaveCSS(
		'background-color',
		'rgba(0, 0, 0, 0)',
	)
	expect(errors).toEqual([])
})

test('tones: the bar takes the status role; the selected neutral bar does not', async ({
	page,
}) => {
	const errors = await open(page, 'tones')
	const fill = (name: string) =>
		row(page, name)
			.locator('[data-slot="waterfall-bar"] > span')
			.evaluate((n) => getComputedStyle(n).backgroundColor)
	const neutral = await fill('app.css')
	const danger = await fill('api/user')
	const warning = await fill('inter.woff2')
	expect(new Set([neutral, danger, warning, await fill('/')]).size).toBe(4)
	await expect(row(page, 'api/user')).toBeVisible()
	await expect(
		row(page, 'api/user').getByRole('gridcell', { name: '503' }),
	).toBeVisible()
	expect(errors).toEqual([])
})

test('the indicator turns as a span opens; a leaf keeps the slot', async ({
	page,
}) => {
	const errors = await open(page, 'collapsed')
	const indicator = () =>
		row(page, 'POST /checkout').locator('[data-slot="waterfall-indicator"]')
	const turn = () =>
		indicator().evaluate((el) => getComputedStyle(el).transform)
	expect(await turn()).toBe('none')
	await indicator().click()
	await settled(page)
	expect(await turn()).not.toBe('none')
	// Labels line up: a leaf's label starts after the slot a branch's chevron has.
	const labelX = (name: string) =>
		row(page, name)
			.locator('[data-slot="waterfall-row-header"] > span:last-child')
			.evaluate((n) => n.getBoundingClientRect().x)
	expect(await labelX('auth.verify')).toBeGreaterThan(
		await labelX('POST /checkout'),
	)
	expect(errors).toEqual([])
})

test('reduced motion: the indicator turns at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const errors = await open(page, 'collapsed')
	await expect(
		row(page, 'POST /checkout').locator('[data-slot="waterfall-indicator"]'),
	).toHaveCSS('transition-duration', '0s')
	expect(errors).toEqual([])
})

test('zoom: the axis and bars follow the range', async ({ page }) => {
	const errors = await open(page, 'zoom')
	const labels = () =>
		page.locator('[data-slot="waterfall-tick"]').allInnerTexts()
	const before = await labels()
	await page.getByRole('button', { name: 'Zoom in' }).click()
	await expect.poll(labels).not.toEqual(before)
	await page.getByRole('button', { name: 'Reset' }).click()
	await expect.poll(labels).toEqual(before)
	expect(errors).toEqual([])
})

test('controller and expansion: Expand all and Collapse all', async ({
	page,
}) => {
	const errors = await open(page, 'collapsed')
	await page.getByRole('button', { name: 'Expand all' }).click()
	await expect(row(page, 'db.query carts')).toBeVisible()
	await page.getByRole('button', { name: 'Collapse all' }).click()
	await expect(
		page.getByRole('rowheader', { name: 'db.query carts' }),
	).toHaveCount(0)
	expect(errors).toEqual([])
})

test('a large trace renders only the open spans and expands all of them', async ({
	page,
}) => {
	const errors = await open(page, 'large')
	await expect(page.getByRole('rowheader')).toHaveCount(200)
	await page.getByRole('button', { name: 'Expand all' }).click()
	await expect(page.getByRole('rowheader')).toHaveCount(2200)
	await page.keyboard.press('Tab')
	await page.keyboard.press('Tab')
	await page.keyboard.press('End')
	await expect(page.getByRole('row', { name: /job 2000/ })).toBeFocused()
	expect(errors).toEqual([])
})

test('native class, style, id, data and handlers land on the treegrid; header={false} drops the header', async ({
	page,
}) => {
	const errors = await open(page, 'native')
	const host = page.getByTestId('native-waterfall')
	await expect(host).toHaveRole('treegrid')
	await expect(host).toHaveAttribute('id', 'native-waterfall')
	await expect(host).toHaveClass(/\bapp-waterfall\b/)
	expect(
		await host.evaluate((n) =>
			(n as HTMLElement).style.getPropertyValue('--app-mark'),
		),
	).toBe('1')
	// Glaze's grid survives the app's style.
	await expect(host).toHaveCSS('display', 'grid')
	await expect(page.getByRole('columnheader')).toHaveCount(0)
	await page.keyboard.press('Tab')
	await page.keyboard.press('ArrowDown')
	await expect(page.locator('[data-readout="keys"]')).toHaveText('1')
	expect(errors).toEqual([])
})

test('leak: an unmounted waterfall leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-waterfall--expanded')
	await skipOnDevServer(page)
	await row(page, 'cart.load').click()
	await page.getByRole('button', { name: 'Collapse all' }).click()
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="waterfall"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="waterfall"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})
