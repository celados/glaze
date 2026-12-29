import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Calendar on UI SDK (docs/ui-sdk-migration/components/calendar.md): the
// days' look per state, ranges, months, forms of selection and Glaze's
// layering. Keyboard, focus and ARIA are the conformance contract
// (tests/conformance/calendar.contract.ts).

const story = (name: string) => `fluid-calendar--${name}`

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

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)
const day = (page: Page, date: string) =>
	page.locator(`[data-slot="calendar-day"][data-value="${date}"]`).first()
const style = (locator: Locator, property: string) =>
	locator.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), property)
const fill = (page: Page, date: string) =>
	style(day(page, date).locator('span').nth(1), 'background-color')
const band = (page: Page, date: string) =>
	style(day(page, date).locator('span').first(), 'background-color')
const clear = 'rgba(0, 0, 0, 0)'

test.describe('Calendar', () => {
	test('a pick fills the day in the solid color; today is bold', async ({
		page,
	}) => {
		const done = await open(page, 'single')
		expect(await fill(page, '2026-10-20')).toBe(clear)
		await page
			.getByRole('gridcell', { name: 'Tuesday, October 20, 2026' })
			.click()
		await expect(readout(page, 'value')).toHaveText('2026-10-20')
		await expect(readout(page, 'reason')).toHaveText('item-press')
		await page.mouse.move(0, 0)
		await expect.poll(() => fill(page, '2026-10-20')).not.toBe(clear)
		await expect.poll(() => fill(page, '2026-10-14')).toBe(clear)
		const weight = (date: string) =>
			style(day(page, date).locator('span').nth(1), 'font-variation-settings')
		expect(await weight('2026-10-16')).not.toBe(await weight('2026-10-15'))
		done()
	})

	test('a range starts on the first pick, previews, ends on the second; the band joins the ends', async ({
		page,
	}) => {
		const done = await open(page, 'range')
		expect(await band(page, '2026-10-15')).not.toBe(clear)
		expect(await band(page, '2026-10-20')).toBe(clear)
		await day(page, '2026-10-19').click()
		await day(page, '2026-10-22').hover()
		await expect(day(page, '2026-10-21')).toHaveAttribute('data-preview', '')
		expect(await band(page, '2026-10-21')).not.toBe(clear)
		await expect(readout(page, 'value')).toHaveText('2026-10-14 → 2026-10-17')
		await day(page, '2026-10-22').click()
		await expect(readout(page, 'value')).toHaveText('2026-10-19 → 2026-10-22')
		await page.mouse.move(0, 0)
		await expect.poll(() => band(page, '2026-10-20')).not.toBe(clear)
		expect(await band(page, '2026-10-15')).toBe(clear)
		done()
	})

	test('Escape before the end puts the previous range back', async ({
		page,
	}) => {
		const done = await open(page, 'range')
		await day(page, '2026-10-05').click()
		await expect(day(page, '2026-10-05')).toHaveAttribute(
			'data-range-start',
			'',
		)
		await page.keyboard.press('Escape')
		await expect(day(page, '2026-10-05')).not.toHaveAttribute(
			'data-range-start',
			'',
		)
		await expect(day(page, '2026-10-14')).toHaveAttribute(
			'data-range-start',
			'',
		)
		await expect(readout(page, 'value')).toHaveText('2026-10-14 → 2026-10-17')
		done()
	})

	test('two months draw each date once and page together', async ({ page }) => {
		const done = await open(page, 'two-months')
		await expect(page.getByRole('grid')).toHaveCount(2)
		await expect(page.locator('[data-value="2026-11-02"]')).toHaveCount(1)
		await expect(
			page.getByRole('heading', { name: 'Oct – Nov 2026' }),
		).toBeVisible()
		await page.getByRole('button', { name: 'Next month' }).click()
		await expect(
			page.getByRole('heading', { name: 'Dec 2026 – Jan 2027' }),
		).toBeVisible()
		done()
	})

	test('booked days are struck through, focusable and never picked', async ({
		page,
	}) => {
		const done = await open(page, 'booked')
		const booked = day(page, '2026-10-20')
		await expect(booked).toHaveAttribute('data-unavailable', '')
		expect(
			await style(booked.locator('span').nth(1), 'text-decoration-line'),
		).toBe('line-through')
		await expect(booked).toHaveAttribute('aria-disabled', 'true')
		await day(page, '2026-10-22').click()
		// A range never spans a booked day (the 25th is a Sunday): past it, no day
		// can end the range (UI SDK disables them until the range ends).
		await expect(day(page, '2026-10-26')).toHaveAttribute('data-disabled', '')
		await expect(day(page, '2026-10-24')).not.toHaveAttribute(
			'data-disabled',
			'',
		)
		await day(page, '2026-10-26').click({ force: true })
		await expect(readout(page, 'value')).toHaveText('none')
		await day(page, '2026-10-24').click()
		await expect(readout(page, 'value')).toHaveText('2026-10-22 → 2026-10-24')
		done()
	})

	test('a day detail sits under the number; the day keeps its date as its name', async ({
		page,
	}) => {
		const done = await open(page, 'day-detail')
		const cell = page.getByRole('gridcell', {
			name: 'Tuesday, October 6, 2026',
		})
		await expect(cell).toContainText('$')
		const [number, detail] = await cell
			.locator('span span')
			.evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().top))
			.then((tops) => [0, tops[0]!])
		expect(detail).toBeGreaterThan(number)
		await expect(day(page, '2026-09-30').locator('span span')).toHaveCount(0)
		done()
	})

	test('compact days are the compact control height; outside days can be hidden', async ({
		page,
	}) => {
		const done = await open(page, 'compact')
		const [compact, regular] = await page
			.locator('[data-slot="calendar"]')
			.evaluateAll((nodes) =>
				nodes.map(
					(n) =>
						n
							.querySelector('[data-value="2026-10-14"]')!
							.getBoundingClientRect().height,
				),
			)
		expect(compact).toBeLessThan(regular!)
		expect(regular).toBe(36)
		const second = page.locator('[data-slot="calendar"]').nth(1)
		await expect(second.locator('[data-value="2026-09-30"]')).toHaveCount(0)
		await expect(second.locator('[data-slot="calendar-week"]')).toHaveCount(6)
		done()
	})

	test('bounds disable the days outside and stop Previous at its month', async ({
		page,
	}) => {
		const done = await open(page, 'bounds')
		await expect(day(page, '2026-10-09')).toHaveAttribute('data-disabled', '')
		await expect(
			page.getByRole('button', { name: 'Previous month' }),
		).toBeDisabled()
		expect(
			await style(day(page, '2026-10-09').locator('span').nth(1), 'color'),
		).not.toBe(
			await style(day(page, '2026-10-12').locator('span').nth(1), 'color'),
		)
		done()
	})

	test('disabled has no tab stop and is dimmed; read-only moves focus but picks nothing', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const [disabled, readOnly] = [0, 1].map((n) =>
			page.locator('[data-slot="calendar"]').nth(n),
		)
		await expect(disabled.locator('[tabindex="0"]')).toHaveCount(0)
		expect(await style(disabled, 'opacity')).toBe('0.5')
		const selected = readOnly.getByRole('gridcell', {
			name: 'Friday, October 16, 2026',
		})
		await selected.focus()
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('Enter')
		await expect(selected).toHaveAttribute('aria-selected', 'true')
		await expect(
			readOnly.getByRole('gridcell', { name: 'Saturday, October 17, 2026' }),
		).toBeFocused()
		done()
	})

	test('a controller picks a date and turns to it', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Pick October 28' }).click()
		await expect(day(page, '2026-10-28')).toHaveAttribute(
			'aria-selected',
			'true',
		)
		await page.getByRole('button', { name: 'Go to Christmas' }).click()
		await expect(readout(page, 'month')).toHaveText('2026-12')
		await expect(
			page.getByRole('gridcell', { name: 'Friday, December 25, 2026' }),
		).toBeFocused()
		done()
	})

	test('a locale names and orders the weekdays; the arrows take their names; right to left the chevrons turn', async ({
		page,
	}) => {
		const done = await open(page, 'locale')
		const german = page.locator('[data-slot="calendar"]').first()
		await expect(german.getByRole('columnheader').first()).toHaveAccessibleName(
			'Montag',
		)
		await expect(
			german.getByRole('button', { name: 'Folgemonat' }),
		).toBeVisible()
		const icon = (n: number) =>
			page
				.getByRole('button', { name: /Previous|Vormonat/ })
				.nth(n)
				.locator('svg')
		expect(await style(icon(0), 'scale')).not.toBe(
			await style(icon(1), 'scale'),
		)
		done()
	})

	test('composed from the layers: the same grid, names and picks as the pre-bound calendar', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const index of [0, 1]) {
			const root = page.locator('[data-slot="calendar"]').nth(index)
			await expect(
				root.getByRole('grid', { name: 'October 2026' }),
			).toBeVisible()
			const target = root.getByRole('gridcell', {
				name: 'Thursday, October 22, 2026',
			})
			await target.click()
			await expect(target).toHaveAttribute('aria-selected', 'true')
			await page.keyboard.press('ArrowLeft')
			await expect(
				root.getByRole('gridcell', { name: 'Wednesday, October 21, 2026' }),
			).toBeFocused()
		}
		done()
	})

	test('unmounting leaves no calendar alive', async ({ page }) => {
		const done = await open(page, 'single')
		await skipOnDevServer(page)
		await day(page, '2026-10-20').click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="calendar"]'),
			)
			await switchStory(page, story('single'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="calendar"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="calendar"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="calendar"]'))
			.toBe(0)
		done()
	})
})

test('several months: a caption per month, the heading kept for screen readers and live', async ({
	page,
}) => {
	const done = await open(page, 'two-months')
	const grids = page.getByRole('grid')
	await expect(grids).toHaveCount(2)
	// Each grid is named by its month; the captions are drawn, not read.
	await expect(grids.nth(0)).toHaveAccessibleName(/Oct/)
	await expect(grids.nth(1)).toHaveAccessibleName(/Nov/)
	const captions = page
		.locator('[role="grid"]')
		.locator('xpath=preceding-sibling::div[@aria-hidden="true"]')
	await expect(captions).toHaveText(['Oct 2026', 'Nov 2026'])
	const heading = page.getByRole('heading', { level: 2 })
	await expect(heading).toHaveText(/Oct.*Nov/)
	// Visually hidden, still in the accessibility tree.
	expect((await heading.boundingBox())!.width).toBeLessThanOrEqual(1)
	// Next sits at the far end of the second month's caption row.
	const next = (await page
		.getByRole('button', { name: /next/i })
		.boundingBox())!
	const second = (await captions.nth(1).boundingBox())!
	const grid = (await grids.nth(1).boundingBox())!
	expect(
		Math.abs(next.y + next.height / 2 - (second.y + second.height / 2)),
	).toBeLessThan(2)
	expect(next.x + next.width).toBeGreaterThan(grid.x + grid.width - 4)
	await page.getByRole('button', { name: /next/i }).click()
	await expect(captions).toHaveText(['Dec 2026', 'Jan 2027'])
	done()
})

test('single month: no captions, the heading shows', async ({ page }) => {
	const done = await open(page, 'single')
	const heading = page.getByRole('heading', { level: 2 })
	expect((await heading.boundingBox())!.width).toBeGreaterThan(40)
	done()
})

test('stacked: months one under the other, sharing the first weekday row', async ({
	page,
}) => {
	const done = await open(page, 'stacked')
	const grids = page.getByRole('grid')
	const first = (await grids.nth(0).boundingBox())!
	const second = (await grids.nth(1).boundingBox())!
	expect(Math.abs(first.x - second.x)).toBeLessThan(1)
	expect(second.y).toBeGreaterThan(first.y + first.height)
	// The second month's weekday headers stay column headers, drawn by the first.
	const heads = grids.nth(1).getByRole('columnheader')
	await expect(heads).toHaveCount(7)
	expect((await heads.first().boundingBox())!.height).toBeLessThanOrEqual(1)
	expect(
		(await grids.nth(0).getByRole('columnheader').first().boundingBox())!
			.height,
	).toBeGreaterThan(20)
	done()
})

test('cellSize sets the day square; a toned detail takes its status color, a selected day its fill text', async ({
	page,
}) => {
	const done = await open(page, 'cell-size')
	const box = (await day(page, '2026-10-14').boundingBox())!
	expect(box.width).toBeCloseTo(56, 0)
	expect(box.height).toBeCloseTo(56, 0)
	const color = (date: string) =>
		day(page, date)
			.locator('span span')
			.evaluate((node) => getComputedStyle(node).color)
	// $80 on the 5th is a good deal; $100 on the 1st is not.
	expect(await color('2026-10-05')).not.toBe(await color('2026-10-01'))
	await day(page, '2026-10-05').click()
	const fill = () =>
		day(page, '2026-10-05')
			.locator('span')
			.nth(1)
			.evaluate((node) => getComputedStyle(node).color)
	// The selected fill fades in: compare once the colors settle.
	await expect
		.poll(async () => (await color('2026-10-05')) === (await fill()))
		.toBe(true)
	done()
})

test('week numbers: the ISO week before each row, hidden from assistive technology', async ({
	page,
}) => {
	const done = await open(page, 'week-numbers')
	const column = page.locator('[aria-hidden="true"]', { hasText: /^40/ })
	await expect(column.locator('span')).toHaveText([
		'40',
		'41',
		'42',
		'43',
		'44',
	])
	const rows = page.getByRole('grid').getByRole('row')
	// Each number sits on its week's row (the first row is the weekday heads).
	for (let i = 0; i < 5; i++) {
		const number = (await column.locator('span').nth(i).boundingBox())!
		const row = (await rows.nth(i + 1).boundingBox())!
		expect(Math.abs(number.y - row.y)).toBeLessThan(1.5)
	}
	done()
})
