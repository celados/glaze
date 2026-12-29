import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Timeline on UI SDK (docs/ui-sdk-migration/components/timeline.md): the
// markers, connectors and text of an activity list and of steps (the old
// Steps scenarios: complete, current, upcoming; a row or a column; right to
// left). List semantics, the tab stop and the arrows are the conformance
// contract (tests/conformance/timeline.contract.ts).

const story = (name: string) => `fluid-timeline--${name}`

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

const part = (item: Locator, slot: string) =>
	item.locator(`[data-slot="timeline-${slot}"]`)

/** A part's computed style properties. */
const computed = (target: Locator, ...names: string[]) =>
	target.evaluate(
		(n, names) =>
			names.map((name) => getComputedStyle(n).getPropertyValue(name)),
		names,
	)

const visible = (target: Locator) =>
	target.evaluate((n) => getComputedStyle(n).display !== 'none')

test.describe('Timeline', () => {
	test('a complete step is filled and ticked, the current one ringed and semibold, an upcoming one hollow and muted', async ({
		page,
	}) => {
		const done = await open(page, 'status')
		const list = page.getByRole('list', { name: 'Order status' })
		const placed = list.getByRole('listitem', { name: 'Order placed' })
		const shipped = list.getByRole('listitem', {
			name: 'Shipped, in progress',
		})
		const delivered = list.getByRole('listitem', { name: 'Delivered' })

		const [fill, border] = await computed(
			part(placed, 'marker'),
			'background-color',
			'border-top-color',
		)
		expect(fill).toBe(border)
		expect(await visible(part(placed, 'marker').locator('svg'))).toBe(true)

		const [currentFill, currentBorder, currentWidth] = await computed(
			part(shipped, 'marker'),
			'background-color',
			'border-top-color',
			'border-top-width',
		)
		expect(currentFill).not.toBe(currentBorder)
		expect(currentBorder).toBe(border)
		expect(currentWidth).toBe('2px')
		expect(await visible(part(shipped, 'marker').locator('svg'))).toBe(false)

		const [upcomingBorder] = await computed(
			part(delivered, 'marker'),
			'border-top-color',
		)
		expect(upcomingBorder).not.toBe(border)

		const weight = (item: Locator) =>
			computed(part(item, 'title'), 'font-variation-settings')
		expect((await weight(shipped))[0]).not.toBe((await weight(placed))[0])
		const ink = (item: Locator) => computed(part(item, 'title'), 'color')
		expect((await ink(delivered))[0]).not.toBe((await ink(placed))[0])
		done()
	})

	test('connectors run to the next event, accent after a complete step; the last has none', async ({
		page,
	}) => {
		const done = await open(page, 'status')
		const items = page.locator('[data-slot="timeline-item"]')
		const first = items.nth(0)
		const second = items.nth(1)
		const line = (await part(first, 'connector').boundingBox())!
		const marker = (await part(first, 'marker').boundingBox())!
		const next = (await part(second, 'marker').boundingBox())!
		// Vertical: under the marker, centered on it, down to the next marker.
		expect(
			Math.abs(line.x + line.width / 2 - (marker.x + marker.width / 2)),
		).toBeLessThan(1)
		expect(line.y).toBeGreaterThanOrEqual(marker.y + marker.height)
		expect(Math.abs(line.y + line.height - next.y)).toBeLessThanOrEqual(3)
		const [complete] = await computed(
			part(first, 'connector'),
			'background-color',
		)
		const [fill] = await computed(part(first, 'marker'), 'background-color')
		expect(complete).toBe(fill)
		const [upcoming] = await computed(
			part(items.nth(2), 'connector'),
			'background-color',
		)
		expect(upcoming).not.toBe(complete)
		expect(await visible(part(items.last(), 'connector'))).toBe(false)
		done()
	})

	test('steps in a row: markers on one line, a connector between each pair, the titles under them', async ({
		page,
	}) => {
		const done = await open(page, 'steps')
		const row = page.getByRole('list', { name: 'Third step' })
		const items = row.getByRole('listitem')
		await expect(items).toHaveCount(4)
		const boxes = await Promise.all(
			[0, 1, 2, 3].map(
				async (i) => (await part(items.nth(i), 'marker').boundingBox())!,
			),
		)
		for (const box of boxes)
			expect(Math.abs(box.y - boxes[0]!.y)).toBeLessThan(1)
		for (let i = 1; i < 4; i++)
			expect(boxes[i]!.x).toBeGreaterThan(boxes[i - 1]!.x + 40)
		const line = (await part(items.nth(0), 'connector').boundingBox())!
		expect(line.height).toBeLessThan(3)
		expect(line.x).toBeGreaterThan(boxes[0]!.x + boxes[0]!.width)
		expect(line.x + line.width).toBeLessThan(boxes[1]!.x)
		const title = (await part(items.nth(0), 'title').boundingBox())!
		expect(title.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height - 1)
		expect(await visible(part(items.nth(3), 'connector'))).toBe(false)
		// The three indicators: nothing done, midway, all complete.
		for (const [name, done] of [
			['First step', 0],
			['Third step', 2],
			['Done', 4],
		] as const)
			await expect(
				page
					.getByRole('list', { name })
					.locator('[data-slot="timeline-item"][data-complete]'),
			).toHaveCount(done)
		done()
	})

	test('right to left: the row runs from the right, Left moves on, and it stops at the end', async ({
		page,
	}) => {
		const done = await open(page, 'right-to-left')
		const row = page.getByRole('list', { name: 'Checkout, right to left' })
		const cart = row.getByRole('listitem', { name: 'Cart' })
		const shipping = row.getByRole('listitem', { name: 'Shipping' })
		const review = row.getByRole('listitem', { name: 'Review' })
		expect((await cart.boundingBox())!.x).toBeGreaterThan(
			(await shipping.boundingBox())!.x,
		)
		await shipping.focus()
		await page.keyboard.press('ArrowLeft')
		await page.keyboard.press('ArrowLeft')
		await expect(review).toBeFocused()
		// `loop={false}`: Left again stays on the last step.
		await page.keyboard.press('ArrowLeft')
		await expect(review).toBeFocused()
		done()
	})

	test('an app glyph replaces the tick in the marker', async ({ page }) => {
		const done = await open(page, 'icons')
		const released = page.getByRole('listitem', { name: 'Released' })
		const glyphs = part(released, 'marker').locator('svg')
		await expect(glyphs).toHaveCount(1)
		expect(await visible(glyphs)).toBe(true)
		expect((await glyphs.boundingBox())!.width).toBeCloseTo(12, 0)
		done()
	})

	test('color re-tones complete and current steps', async ({ page }) => {
		const done = await open(page, 'toned')
		const fill = (list: string) =>
			computed(
				part(
					page.getByRole('list', { name: list }).getByRole('listitem').first(),
					'marker',
				),
				'background-color',
			)
		expect((await fill('Success'))[0]).not.toBe((await fill('Ink'))[0])
		done()
	})

	test('composed from the layers: the same look as the pre-bound steps', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		const look = (list: string) =>
			page.getByRole('list', { name: list }).evaluate((root) =>
				[...root.querySelectorAll('[data-slot]')].map((n) => {
					const style = getComputedStyle(n)
					const box = n.getBoundingClientRect()
					return [
						n.getAttribute('data-slot'),
						style.display,
						style.backgroundColor,
						style.borderTopColor,
						style.color,
						Math.round(box.width),
						Math.round(box.height),
					].join(' ')
				}),
			)
		expect(await look('Composed')).toEqual(await look('Pre-bound'))
		done()
	})

	test('unmounting leaves no timeline alive', async ({ page }) => {
		const done = await open(page, 'status')
		await skipOnDevServer(page)
		await page.getByRole('button', { name: 'Go to current step' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="timeline"]'),
			)
			await switchStory(page, story('status'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="timeline"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="timeline"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="timeline"]'))
			.toBe(0)
		done()
	})
})
