import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// ToolApproval (patterns/agents) through
// stories/previews/tool-approval-preview.tsx; restored from 0b602f58^
// tests/agents-media.spec.ts.

test('tool approval denies, then approves through to complete', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-tool-approval--default')
	const details = page.getByRole('button', { name: 'View details' })
	await expect(details).toHaveAttribute('aria-expanded', 'true')
	await expect(
		page.getByRole('region', { name: 'View details' }),
	).toContainText('bun test tests/a11y.test.tsx')
	await page.getByRole('button', { name: 'Deny', exact: true }).click()
	await expect(page.getByRole('button', { name: 'Allow once' })).toHaveCount(0)
	await expect(page.getByText('Denied', { exact: true })).toBeVisible()
	await page.getByRole('button', { name: 'Replay' }).click()
	await page.getByRole('button', { name: 'Allow once' }).click()
	await expect(page.locator('[aria-busy="true"]')).toContainText('Approving')
	await expect(details).toHaveAttribute('aria-expanded', 'false')
	await expect(page.getByText('Completed', { exact: true })).toBeVisible()
	expect(errors).toEqual([])
})

test('approving from the keyboard keeps focus in the card', async ({
	page,
}) => {
	await openStory(page, 'patterns-agents-tool-approval--default')
	await page.getByRole('button', { name: 'Allow once' }).focus()
	await page.keyboard.press('Enter')
	const details = page.getByRole('button', { name: 'View details' })
	await expect(details).toHaveAttribute('aria-expanded', 'false')
	await expect(details).toBeFocused()
})
