import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// PullToRefresh (patterns/effects/pull-to-refresh) through the activity feed
// in stories/previews/gesture-input-previews.tsx. The feed scrolls in Glaze's
// ScrollArea; a pull from its top refreshes it.

const STORY = 'patterns-effects-pull-to-refresh--default'

test('a pull past the threshold refreshes the feed', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const feed = page.getByRole('region', { name: 'Activity feed' })
	await expect(feed).toBeVisible()
	await expect(feed).toHaveAttribute('aria-busy', 'false')
	const box = (await feed.getByText('Motion review approved').boundingBox())!
	await page.mouse.move(box.x + 20, box.y + 4)
	await page.mouse.down()
	await page.mouse.move(box.x + 20, box.y + 60, { steps: 6 })
	await expect(feed.getByText('Pull to refresh')).toBeVisible()
	await page.mouse.move(box.x + 20, box.y + 260, { steps: 12 })
	await expect(feed.getByText('Release to refresh')).toBeVisible()
	await page.mouse.up()
	await expect(feed).toHaveAttribute('aria-busy', 'true')
	await expect(feed.getByText('Refreshing')).toBeVisible()
	await expect(feed.getByText('You’re all caught up')).toBeVisible({
		timeout: 4000,
	})
	await expect(feed).toHaveAttribute('aria-busy', 'false')
	await expect(feed.getByText('1 refreshed')).toBeVisible()
	expect(errors).toEqual([])
})

test('a short pull springs back without refreshing', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const feed = page.getByRole('region', { name: 'Activity feed' })
	const box = (await feed.getByText('Motion review approved').boundingBox())!
	await page.mouse.move(box.x + 20, box.y + 4)
	await page.mouse.down()
	await page.mouse.move(box.x + 20, box.y + 40, { steps: 5 })
	await page.mouse.up()
	await expect(feed).toHaveAttribute('aria-busy', 'false')
	await page.waitForTimeout(1200)
	await expect(feed.getByText('live')).toBeVisible()
	await expect(feed.getByText('You’re all caught up')).toHaveCount(0)
	expect(errors).toEqual([])
})

test('a feed scrolled down scrolls instead of pulling', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const feed = page.getByRole('region', { name: 'Activity feed' })
	await feed.getByText('Registry checks passed').hover()
	await page.mouse.wheel(0, 200)
	const box = (await feed.getByText('Docs comment resolved').boundingBox())!
	await page.mouse.move(box.x + 20, box.y)
	await page.mouse.down()
	await page.mouse.move(box.x + 20, box.y + 200, { steps: 10 })
	await page.mouse.up()
	await expect(feed).toHaveAttribute('aria-busy', 'false')
	await expect(feed.getByText('Refreshing')).toBeHidden()
	expect(errors).toEqual([])
})
