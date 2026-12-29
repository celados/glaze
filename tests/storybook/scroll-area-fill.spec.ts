import { expect, test } from '@playwright/test'

import { openStory } from './story'

// With a horizontal scrollbar the content grows as wide as it needs (UI SDK),
// and never narrower than the viewport: a `width: 100%` table fills a
// horizontal ScrollArea and a wider one scrolls.
test('a horizontal ScrollArea is at least as wide as its viewport and scrolls wider content', async ({
	page,
}) => {
	await openStory(page, 'probes--scroll-area-fill')
	const measure = (name: string) =>
		page.getByRole('region', { name }).evaluate((viewport) => ({
			viewport: viewport.clientWidth,
			table: viewport.querySelector('table')!.getBoundingClientRect().width,
			scroll: viewport.scrollWidth,
		}))
	const narrow = await measure('Narrow')
	expect(narrow.table).toBeCloseTo(narrow.viewport, 0)
	expect(narrow.scroll).toBe(narrow.viewport)
	const wide = await measure('Wide')
	expect(wide.table).toBeGreaterThanOrEqual(1200)
	expect(wide.scroll).toBeGreaterThan(wide.viewport)
})
