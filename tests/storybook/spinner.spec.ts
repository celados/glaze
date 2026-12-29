import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

test('the glyph is two arcs on one eased lap: a turning group and a breathing circle on the 1s token', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-spinner--default')
	const spinner = page.getByRole('status').first()
	await expect(spinner).toHaveAttribute('role', 'status')
	const turn = spinner.locator('svg > g')
	const circle = turn.locator('circle')
	await expect(circle).toHaveAttribute('r', '6.25')
	await expect(circle).toHaveAttribute('stroke-width', '1.5')
	const read = (el: Element) => {
		const s = getComputedStyle(el)
		return {
			duration: s.animationDuration,
			ease: s.animationTimingFunction,
			count: s.animationIterationCount,
		}
	}
	const a = await turn.evaluate(read)
	const b = await circle.evaluate(read)
	expect(a).toEqual({
		duration: '1s',
		ease: 'cubic-bezier(0.65, 0, 0.35, 1)',
		count: 'infinite',
	})
	expect(b).toEqual(a)
	// The dash breathes between two dots and two long arcs.
	const dashes = new Set<string>()
	for (let i = 0; i < 12; i++) {
		dashes.add(
			await circle.evaluate((el) => getComputedStyle(el).strokeDasharray),
		)
		await page.waitForTimeout(90)
	}
	expect(dashes.size).toBeGreaterThan(4)
	expect(errors).toEqual([])
})
