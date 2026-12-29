import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// FileDiff (patterns/agents) through stories/previews/file-diff-preview.tsx;
// restored from 0b602f58^ tests/agents.spec.ts.

test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

test('a file diff streams open, closes when complete, reopens and copies', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-file-diff--default')
	const trigger = page.getByRole('button', { name: /src\/runner.ts/ })
	await expect(trigger).toHaveAttribute('aria-expanded', 'true')
	await expect(
		page.getByRole('region', { name: /src\/runner.ts/ }),
	).toBeVisible()
	await expect(trigger).toHaveAttribute('aria-expanded', 'false', {
		timeout: 6000,
	})
	await expect(trigger).toContainText('+2')
	await expect(trigger).toContainText('−1')
	await trigger.click()
	await expect(trigger).toHaveAttribute('aria-expanded', 'true')
	const changes = page.getByRole('region', { name: /src\/runner.ts/ })
	await expect(changes.getByText('return normalize(result);')).toBeVisible()
	await expect(changes.getByText('return execute(task);')).toBeVisible()
	await page.getByRole('button', { name: 'Copy diff' }).click()
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
	expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
		'return normalize(result);',
	)
	// Keyboard: Enter on the trigger closes it again.
	await trigger.focus()
	await page.keyboard.press('Enter')
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
	expect(errors).toEqual([])
})

test('a file diff highlights its lines', async ({ page }) => {
	await openStory(page, 'patterns-agents-file-diff--default')
	await expect
		.poll(() =>
			page
				.getByRole('region', { name: /src\/runner.ts/ })
				.locator('span[style*="light-dark("]')
				.count(),
		)
		.toBeGreaterThan(5)
})
