import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// ToolResult (patterns/agents) through stories/previews/tool-result-preview.tsx;
// restored from 0b602f58^ tests/agents.spec.ts.

test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

test('a terminal result collapses when it passes, reopens and runs again', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-tool-result--terminal')
	const running = page.getByRole('button', { name: /Running accessibility/ })
	await expect(running).toHaveAttribute('aria-expanded', 'true')
	// One run at a time: no retry while it runs.
	await expect(page.getByRole('button', { name: 'Run again' })).toBeDisabled()
	const terminal = page.getByRole('button', { name: /Tests passed/ })
	await expect(terminal).toHaveAttribute('aria-expanded', 'false', {
		timeout: 6000,
	})
	await terminal.click()
	await expect(page.getByRole('log')).toContainText('49 pass · 0 fail')
	await page.getByRole('button', { name: 'Copy result' }).click()
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
	const again = page.getByRole('button', { name: 'Run again' })
	await expect(again).toBeEnabled()
	await again.click()
	await expect(
		page.getByRole('button', { name: /Running accessibility/ }),
	).toBeVisible()
	expect(errors).toEqual([])
})

test('a running result follows its output to the end', async ({ page }) => {
	await openStory(page, 'patterns-agents-tool-result--terminal')
	const log = page.getByRole('log')
	await expect(log).toContainText('Citations expanded', { timeout: 4000 })
	// The capped log scrolls in a ScrollArea and stays at its end (stickToEnd).
	await expect
		.poll(() =>
			log.evaluate(
				(element) =>
					element.scrollHeight - element.scrollTop - element.clientHeight,
			),
		)
		.toBeLessThan(2)
})

test('a failed request stays open on its response', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-agents-tool-result--request')
	await expect(
		page.getByRole('button', { name: /Request failed/ }),
	).toBeVisible({
		timeout: 6000,
	})
	await expect(page.getByRole('log')).toContainText('rate_limit_exceeded')
	await expect(
		page.getByRole('button', { name: /Request failed/ }),
	).toHaveAttribute('aria-expanded', 'true')
	expect(errors).toEqual([])
})
