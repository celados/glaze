import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Patterns/Blocks/Chat (stories/patterns/blocks/chat-turn.tsx): the Fluid chat
// primitives composed into one agent turn; restored from 0b602f58^.
test('an agent turn: steps, a clarifying question, a queued follow-up, the reply', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-blocks-chat--agent-turn')
	const input = page.getByRole('textbox', { name: 'Message' })
	await input.click()
	await page.keyboard.type('What shipped?')
	await page.keyboard.press('Enter')
	await expect(page.getByText('What shipped?')).toBeVisible()
	await expect(page.getByText('Searching the changelog')).toBeVisible()

	// While the agent works, a send is queued instead of dispatched.
	await page.keyboard.type('Also the docs')
	await page.keyboard.press('Enter')
	await expect(input).toHaveValue('')

	await expect(page.getByText('Who is the summary for?')).toBeVisible({
		timeout: 10_000,
	})
	await page.getByRole('radio', { name: /Users/ }).click()
	await expect(page.getByText('Who is the summary for?')).toHaveCount(0)
	await expect(page.getByText(/Here is the summary for “Users”/)).toBeVisible({
		timeout: 10_000,
	})
	// The queued message dispatched once the turn ended.
	await expect(
		page.getByText(/Here is the summary for “Also the docs”/),
	).toBeVisible({
		timeout: 10_000,
	})
	expect(errors).toEqual([])
})

test('Stop withdraws a question the agent is still waiting on', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-chat--agent-turn')
	await page.getByRole('textbox', { name: 'Message' }).click()
	await page.keyboard.type('What shipped?')
	await page.keyboard.press('Enter')
	await expect(page.getByText('Who is the summary for?')).toBeVisible({
		timeout: 10_000,
	})
	await page.getByRole('button', { name: 'Stop' }).click()
	await expect(page.getByText('Who is the summary for?')).toHaveCount(0)
	await expect(page.getByText(/Here is the summary for/)).toHaveCount(0)
})
