import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('attachments retry, toggle audio, preview images and remove', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-attachment-upload--default')
	await page.getByRole('button', { name: 'Retry launch-brief.pdf' }).click()
	await expect(
		page.getByRole('button', { name: 'Remove launch-brief.pdf' }),
	).toBeVisible({ timeout: 5000 })
	await page.getByRole('button', { name: 'Play launch-note.m4a' }).click()
	await expect(
		page.getByRole('button', { name: 'Pause launch-note.m4a' }),
	).toBeVisible()
	const preview = page.getByRole('button', {
		name: 'Preview orange-flowers.jpg',
	})
	await preview.click()
	const dialog = page.getByRole('dialog', {
		name: 'Preview of orange-flowers.jpg',
	})
	await expect(dialog).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(dialog).not.toBeVisible()
	await expect(preview).toBeFocused()
	await page.getByRole('button', { name: 'Remove orange-flowers.jpg' }).click()
	await expect(
		page.getByRole('button', { name: 'Preview orange-flowers.jpg' }),
	).toHaveCount(0)
})

test('files are validated against the size limit and a refused list revokes its object URLs', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-attachment-upload--validation')
	const input = page.locator('input[type=file]')
	await input.setInputFiles({
		name: 'large.txt',
		mimeType: 'text/plain',
		buffer: Buffer.alloc(2048),
	})
	await expect(page.locator('[data-readout="rejected"]')).toHaveText(
		'too-large',
	)
	await input.setInputFiles({
		name: 'small.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('ok'),
	})
	await expect(page.getByText('small.txt')).toBeVisible()
	const remove = page.getByRole('button', { name: 'Remove small.txt' })
	await expect(remove).toBeVisible({ timeout: 5000 })
	await remove.click()
	await expect(page.getByText('small.txt')).toHaveCount(0)

	const revoked: string[] = []
	page.on('console', (message) => {
		if (message.text().startsWith('attachment-url-revoked:'))
			revoked.push(message.text())
	})
	await page.evaluate(() => {
		const revoke = URL.revokeObjectURL
		URL.revokeObjectURL = (url) => {
			console.info(`attachment-url-revoked:${url}`)
			revoke.call(URL, url)
		}
	})
	await page
		.getByRole('button', { name: 'Reject attachment proposals' })
		.click()
	await input.setInputFiles({
		name: 'rejected.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('no'),
	})
	await expect(page.getByText('rejected.txt', { exact: true })).toHaveCount(0)
	await expect.poll(() => revoked.length).toBe(1)
})

test('an oversized file takes no slot from the valid files picked with it', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-attachment-upload--validation')
	const names = ['a', 'b', 'c', 'd', 'e'].map((name) => `${name}.txt`)
	await page.locator('input[type=file]').setInputFiles([
		{ name: 'large.txt', mimeType: 'text/plain', buffer: Buffer.alloc(2048) },
		...names.map((name) => ({
			name,
			mimeType: 'text/plain',
			buffer: Buffer.from('ok'),
		})),
	])
	await expect(page.locator('[data-readout="rejected"]')).toHaveText(
		'too-large',
	)
	for (const name of names) await expect(page.getByText(name)).toBeVisible()
	await expect(page.getByText('large.txt')).toHaveCount(0)
})
