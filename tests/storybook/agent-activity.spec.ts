import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// AgentActivity (patterns/agents) through
// stories/previews/agent-activity-preview.tsx; restored from 0b602f58^
// tests/agents-activity.spec.ts.

for (const kind of ['text', 'steps', 'search', 'tools', 'mixed', 'trace']) {
	test(`activity ${kind} streams, folds when complete, reopens and replays`, async ({
		page,
	}) => {
		const errors = collectErrors(page, [/You have Reduced Motion enabled/])
		await openStory(page, `patterns-agents-agent-activity--${kind}`)
		const preview = page.getByTestId(`agent-activity-${kind}-preview`)
		const activity = preview.locator('[aria-busy]').first()
		await expect(activity).toHaveAttribute('aria-busy', 'true')
		await expect(activity.getByRole('status')).toBeVisible()
		if (kind === 'text') {
			// A streamed row keeps its node while its text grows.
			const row = activity.getByRole('listitem').first()
			await expect(row).toBeVisible()
			await row.evaluate((node) =>
				node.setAttribute('data-testid', 'identity-probe'),
			)
			await expect
				.poll(() => row.textContent())
				.toMatch(/Reading the request and/)
			await expect(row).toHaveAttribute('data-testid', 'identity-probe')
		}
		await expect(activity).toHaveAttribute('aria-busy', 'false', {
			timeout: 18000,
		})
		const trigger = activity.getByRole('button')
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		await trigger.click()
		await expect(trigger).toHaveAttribute('aria-expanded', 'true')
		await expect(activity.getByRole('listitem').first()).toBeVisible()
		await trigger.press('Enter')
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		await preview.getByRole('button', { name: 'Replay' }).click()
		await expect(activity).toHaveAttribute('aria-busy', 'true')
		// Reduced motion: the run completes at once and stays open, unmoved.
		await page.emulateMedia({ reducedMotion: 'reduce' })
		await expect(activity.getByRole('button')).toHaveAttribute(
			'aria-expanded',
			'true',
		)
		await expect(activity.getByRole('list')).toHaveCSS(
			'transform',
			/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/,
		)
		expect(errors).toEqual([])
	})
}

test('a completed capped log scrolls in a ScrollArea and reopens at its top', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await openStory(page, 'patterns-agents-agent-activity--text')
	const preview = page.getByTestId('agent-activity-text-preview')
	const region = preview.getByRole('region')
	await expect(region).toBeVisible()
	// The ScrollArea's viewport: the region's one element that scrolls.
	const scrollTop = (to?: number) =>
		region.evaluate((root, value) => {
			const scroller = [...root.querySelectorAll('*')].find(
				(element) =>
					['auto', 'scroll'].includes(getComputedStyle(element).overflowY) &&
					element.scrollHeight > element.clientHeight,
			)!
			if (value !== undefined) scroller.scrollTop = value
			return scroller.scrollTop
		}, to)
	await scrollTop(10_000)
	await expect.poll(() => scrollTop()).toBeGreaterThan(0)
	const trigger = preview.getByRole('button', { name: /Thought for/ })
	await trigger.click()
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
	await trigger.click()
	await expect.poll(() => scrollTop()).toBe(0)
})
