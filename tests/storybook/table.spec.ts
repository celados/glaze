import { expect, test, type Locator } from '@playwright/test'

import { collectErrors, openStory } from './story'

// The Table's fluid hover: a highlight drawn behind the body rows. Rows that
// scroll under a pointer at rest take it over (followScroll).

const overlaps = async (highlight: Locator, row: Locator) => {
	if ((await highlight.count()) === 0) return false
	const [a, b] = [await highlight.boundingBox(), await row.boundingBox()]
	return (
		!!a && !!b && Math.abs(a.y - b.y) < 1 && Math.abs(a.height - b.height) < 1
	)
}

test('hover follows rows that scroll under a pointer at rest', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-table--basic')
	const alice = page.getByRole('row', { name: /Alice/ })
	const bob = page.getByRole('row', { name: /Bob/ })
	const highlight = page.locator('div:has(> table) > div[aria-hidden="true"]')
	await expect(alice).toBeVisible()
	// Put the table in a short scroller so its rows can move under the pointer.
	const scroller = await page.evaluateHandle(() => {
		const table = [...document.querySelectorAll('table')].find(
			(t) => t.getClientRects().length > 0,
		)!
		const box = table.parentElement!
		const scroller = document.createElement('div')
		scroller.style.cssText = 'height: 110px; overflow: auto'
		box.parentElement!.insertBefore(scroller, box)
		scroller.append(box)
		return scroller
	})
	const first = (await alice.boundingBox())!
	await page.mouse.move(first.x + 20, first.y + first.height / 2)
	await expect.poll(() => overlaps(highlight, alice)).toBe(true)
	// The pointer does not move; the rows scroll up by a row.
	await scroller.evaluate((el, by) => (el.scrollTop = by), first.height)
	await expect.poll(() => overlaps(highlight, bob)).toBe(true)
	// Once the pointer has left, a scroll lights nothing.
	await page.mouse.move(900, 700)
	await expect(highlight).toHaveCount(0)
	await scroller.evaluate((el) => (el.scrollTop = 0))
	await page.waitForTimeout(150)
	await expect(highlight).toHaveCount(0)
	expect(errors).toEqual([])
})
