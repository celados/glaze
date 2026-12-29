import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

/** The polite caption that announces each phase. */
const status = (page: Page) => page.locator('[aria-live="polite"]')

// ImageGeneration (patterns/agents) through
// stories/previews/image-generation-preview.tsx; restored from 0b602f58^
// tests/agents-media.spec.ts.

test('image generation dithers while active and reveals the image', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-image-generation--default')
	const root = page.locator('[aria-busy]').first()
	await expect(root).toHaveAttribute('aria-busy', 'true')
	await expect(
		page.getByRole('img', { name: 'A quiet mountain landscape at sunset' }),
	).toBeVisible()
	await expect
		.poll(() =>
			page
				.locator('canvas')
				.evaluate((canvas) => (canvas as HTMLCanvasElement).width),
		)
		.toBeGreaterThan(0)
	await expect(status(page)).toContainText('Refining details', {
		timeout: 4000,
	})
	await expect(status(page)).toContainText('Image ready', { timeout: 4000 })
	await expect(root).toHaveAttribute('aria-busy', 'false')
	expect(errors).toEqual([])
})

test('image generation completes at once under reduced motion', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await openStory(page, 'patterns-agents-image-generation--default')
	await expect(status(page)).toContainText('Image ready')
	await expect(page.locator('[aria-busy]').first()).toHaveAttribute(
		'aria-busy',
		'false',
	)
})

test('a failed generation offers Try again, which restarts it', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-image-generation--failed')
	const retry = page.getByRole('button', { name: 'Try again' })
	await expect(status(page)).toContainText('Generation failed', {
		timeout: 4000,
	})
	await retry.focus()
	await page.keyboard.press('Enter')
	await expect(retry).toHaveCount(0)
	await expect(page.locator('[aria-busy]').first()).toHaveAttribute(
		'aria-busy',
		'true',
	)
	expect(errors).toEqual([])
})
