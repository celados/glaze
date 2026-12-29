import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Message and MessageBubble (patterns/agents) through
// stories/previews/message-preview.tsx; restored from 0b602f58^
// tests/agents.spec.ts.

test('message rows stream into the live-edge transcript', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-message-bubble--default')
	const log = page.getByRole('log')
	await expect(log).toHaveAttribute('aria-live', 'polite')
	await expect(log).toContainText('What should we include')
	await page
		.getByRole('textbox', { name: 'Message' })
		.fill('Can you summarize the plan?')
	await page.getByRole('button', { name: 'Send' }).click()
	await expect(
		page
			.getByRole('article', { name: 'user message' })
			.filter({ hasText: 'Can you summarize the plan?' }),
	).toBeVisible()
	await expect(log).toHaveAttribute('aria-busy', 'true')
	await expect(
		page
			.getByRole('article', { name: 'assistant message' })
			.filter({ hasText: 'I’d include composing a prompt' }),
	).toBeVisible()
	await expect(log).toHaveAttribute('aria-busy', 'false', { timeout: 8000 })
	await expect(
		page
			.getByRole('article', { name: 'assistant message' })
			.filter({ hasText: 'without losing the reader’s place.' }),
	).toBeVisible()
	expect(errors).toEqual([])
})

test('message composition exposes sender structure and metadata', async ({
	page,
}) => {
	await openStory(page, 'patterns-agents-message--default')
	await expect(
		page.getByRole('article', { name: 'user message' }),
	).toBeVisible()
	await expect(
		page.getByRole('article', { name: 'assistant message' }),
	).toBeVisible()
	await expect(page.getByText('You', { exact: true })).toBeVisible()
	await expect(page.getByText('Assistant', { exact: true })).toBeVisible()
	await expect(page.getByText('Sent', { exact: true })).toBeVisible()
})

test('message bubble avatars progressively group assistant rows', async ({
	page,
}) => {
	await openStory(page, 'patterns-agents-message-bubble-avatars--default')
	const messages = page.getByRole('article')
	await expect(messages).toHaveCount(3, { timeout: 4000 })
	// The follow-up keeps the avatar column but hides its tile.
	await expect(
		messages.nth(2).locator(':scope > [aria-hidden="true"]'),
	).toHaveCount(1)
	await expect(
		messages.nth(1).locator(':scope > [aria-hidden="true"]'),
	).toHaveCount(0)
	await page.getByRole('button', { name: 'Replay' }).click()
	await expect(messages).toHaveCount(1)
	await expect(messages).toHaveCount(3, { timeout: 4000 })
})

test('message bubble show more clamps and releases the text', async ({
	page,
}) => {
	await openStory(page, 'patterns-agents-message-bubble-show-more--default')
	const trigger = page.getByRole('button', { name: 'Show more' })
	const content = page.locator(
		`#${await trigger.getAttribute('aria-controls')}`,
	)
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
	await expect(content).toHaveCSS('-webkit-line-clamp', '4')
	await trigger.click()
	const less = page.getByRole('button', { name: 'Show less' })
	await expect(less).toHaveAttribute('aria-expanded', 'true')
	await expect(content).not.toHaveCSS('-webkit-line-clamp', '4')
	await expect(
		page.getByText('Before publishing, run the accessibility suite once more.'),
	).toBeVisible()
})
