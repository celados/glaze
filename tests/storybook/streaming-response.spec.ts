import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// StreamingResponse (patterns/agents) through
// stories/previews/streaming-response-preview.tsx; restored from 0b602f58^
// tests/agents.spec.ts.

test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

test('a streamed response finishes into copy, feedback and sources', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-streaming-response--default')
	const root = page.locator('[aria-busy]').first()
	await expect(root).toHaveAttribute('aria-busy', 'true')
	await expect(page.getByRole('button', { name: 'Copy response' })).toHaveCount(
		0,
	)
	await expect(page.getByText(/aria-busy while new content/)).toBeVisible()
	await expect(root).toHaveAttribute('aria-busy', 'false', { timeout: 5000 })

	await page.getByRole('button', { name: 'Copy response' }).click()
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()

	// Feedback is one choice: pressing the other moves it, pressing again clears.
	const feedback = page.getByRole('group', { name: 'Feedback' })
	const helpful = feedback.getByRole('button', { name: 'Helpful', exact: true })
	const unhelpful = feedback.getByRole('button', { name: 'Not helpful' })
	await helpful.click()
	await expect(helpful).toHaveAttribute('aria-pressed', 'true')
	await unhelpful.click()
	await expect(unhelpful).toHaveAttribute('aria-pressed', 'true')
	await expect(helpful).toHaveAttribute('aria-pressed', 'false')
	await unhelpful.click()
	await expect(unhelpful).toHaveAttribute('aria-pressed', 'false')

	const sources = page.getByRole('button', { name: /3 sources/ })
	await expect(sources).toHaveAttribute('aria-expanded', 'false')
	await expect(
		page.getByRole('link', { name: 'Motion for React' }),
	).toBeHidden()
	await sources.click()
	await expect(sources).toHaveAttribute('aria-expanded', 'true')
	await expect(
		page.getByRole('link', { name: 'Motion for React' }),
	).toBeVisible()
	await expect(
		page.getByRole('link', { name: /ARIA live regions/ }),
	).toHaveCount(1)
	await sources.press('Enter')
	await expect(sources).toHaveAttribute('aria-expanded', 'false')
	await expect(
		page.getByRole('link', { name: 'Motion for React' }),
	).toBeHidden()

	await page.getByRole('button', { name: 'Retry response' }).click()
	await expect(page.locator('[aria-busy]').first()).toHaveAttribute(
		'aria-busy',
		'true',
	)
	expect(errors).toEqual([])
})
