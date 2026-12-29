import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// ChatMessage and FileThumbnail with remote files (the AI SDK file part).

test.describe('ChatMessage remote files', () => {
	test('a remote image shows, a failed one and a PDF fall back to the glyph, none spin', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'fluid-chat-message--remote-files')
		const frame = page
		await expect(frame.locator('img')).toHaveCount(1)
		await expect(frame.getByRole('img', { name: 'micka.jpg' })).toBeVisible()
		await expect(
			frame.locator('div[role="img"][aria-label="expired.png"]'),
		).toBeVisible()
		await expect(
			frame.locator('div[role="img"][aria-label="report.pdf"]'),
		).toBeVisible()
		await expect(
			frame.getByRole('status', { name: 'Loading preview' }),
		).toHaveCount(0)
		// A failed image request is the expected console noise here.
		expect(
			errors.filter((error) => !/Failed to load|ERR_/.test(error)),
		).toEqual([])
	})
})

test('the meta row’s actions are FF’s 24px squares, revealed on hover', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-chat-message--conversation')
	const copy = page.getByRole('button', { name: 'Copy message' }).first()
	const row = copy.locator('xpath=../..')
	await expect(row).toHaveCSS('opacity', '0')
	await page.getByText('What does “good design” actually mean?').hover()
	await expect(row).toHaveCSS('opacity', '1')
	const box = await copy.boundingBox()
	expect([box?.width, box?.height]).toEqual([24, 24])
	expect(errors).toEqual([])
})
