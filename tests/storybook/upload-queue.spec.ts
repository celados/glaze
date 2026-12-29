import { expect, test, type Page } from '@playwright/test'

import { openStory } from './story'

const id = 'patterns-blocks-upload-queue--default'
const rows = (page: Page) =>
	page.getByRole('list', { name: 'Upload queue' }).getByRole('listitem')

test('retry restarts a failed upload and remove drops its row', async ({
	page,
}) => {
	await openStory(page, id, { theme: 'dark' })
	await expect(rows(page)).toHaveCount(3)
	await page.getByRole('button', { name: 'Retry vendor-contract.pdf' }).click()
	await expect(
		page.getByRole('progressbar', {
			name: 'vendor-contract.pdf upload progress',
		}),
	).toHaveAttribute('aria-valuemax', '100')
	await expect(
		page.getByRole('button', { name: 'Retry vendor-contract.pdf' }),
	).toHaveCount(0)
	await page.getByRole('button', { name: 'Remove brand-assets.zip' }).click()
	await expect(rows(page)).toHaveCount(2)
})

test('picked files join the queue until its limit', async ({ page }) => {
	await openStory(page, id)
	const input = page.locator('#storybook-root input[type="file"]')
	await input.setInputFiles([
		{ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('a') },
		{ name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from('b') },
		{ name: 'extra.txt', mimeType: 'text/plain', buffer: Buffer.from('c') },
	])
	// Five at most: two of the three join the three already queued.
	await expect(rows(page)).toHaveCount(5)
	await expect(page.getByText('notes.txt', { exact: true })).toBeVisible()
	await expect(page.getByText('extra.txt', { exact: true })).toHaveCount(0)
	await expect(page.getByText('Upload limit reached')).toBeVisible()
	await expect(page.getByText('5 of 5 files added')).toBeVisible()
})

test('the browse button opens the picker', async ({ page }) => {
	await openStory(page, id)
	const chooser = page.waitForEvent('filechooser')
	await page.getByRole('button', { name: 'Browse', exact: true }).click()
	expect((await chooser).isMultiple()).toBe(true)
})

test('upload spinner rotates around the SVG center', async ({ page }) => {
	await openStory(page, id)
	// The spinner sits beside its "Uploading" status text in the row.
	const spinner = page
		.getByText('Uploading', { exact: true })
		.locator('xpath=preceding-sibling::span[1]')
		.filter({ visible: true })
		.first()
	await expect(spinner).toBeVisible()
	const offset = await spinner.evaluate((e) => {
		const svg = e.querySelector('svg')!
		const outer = e.getBoundingClientRect(),
			inner = svg.getBoundingClientRect()
		return Math.hypot(
			inner.x + inner.width / 2 - outer.x - outer.width / 2,
			inner.y + inner.height / 2 - outer.y - outer.height / 2,
		)
	})
	expect(offset).toBeLessThan(0.1)
})
