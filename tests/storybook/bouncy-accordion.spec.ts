import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// BouncyAccordion (patterns/effects/bouncy-accordion) through
// stories/previews/overlay-previews.tsx: UI SDK's single-open Accordion with
// sprung rows.

const STORY = 'patterns-effects-bouncy-accordion--default'

test('one row opens at a time and the open one can close', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const calendar = page.getByRole('button', { name: 'Rollout Calendar' })
	const brief = page.getByRole('button', { name: 'Release Brief' })
	await expect(calendar).toHaveAttribute('aria-expanded', 'true')
	await expect(page.getByText('Plan announcements, staging')).toBeVisible()
	await expect(brief).toHaveAttribute('aria-expanded', 'false')
	await expect(page.getByText('Collect launch notes')).toBeHidden()

	await brief.click()
	await expect(brief).toHaveAttribute('aria-expanded', 'true')
	await expect(calendar).toHaveAttribute('aria-expanded', 'false')
	await expect(page.getByText('Collect launch notes')).toBeVisible()
	await expect(page.getByText('Plan announcements, staging')).toBeHidden()

	await brief.click()
	await expect(brief).toHaveAttribute('aria-expanded', 'false')
	await expect(page.getByText('Collect launch notes')).toBeHidden()
	expect(errors).toEqual([])
})

test('the open panel is sized to its text once the spring settles', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	await page.getByRole('button', { name: 'Ship Build' }).click()
	const panel = page.getByRole('region', { name: 'Ship Build' })
	await expect(panel).toBeVisible()
	await expect
		.poll(async () =>
			panel.evaluate(
				(el) =>
					Math.abs(
						el.getBoundingClientRect().height -
							(el.firstElementChild as HTMLElement).offsetHeight,
					) < 1,
			),
		)
		.toBe(true)
	const text = panel.getByText('Track the current artifact')
	const [panelBox, textBox] = await Promise.all([
		panel.boundingBox(),
		text.boundingBox(),
	])
	expect(textBox!.y + textBox!.height).toBeLessThanOrEqual(
		panelBox!.y + panelBox!.height,
	)
	expect(errors).toEqual([])
})

test('keys open rows from their triggers', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const launch = page.getByRole('button', { name: 'Launch Checklist' })
	await launch.focus()
	await page.keyboard.press('Enter')
	await expect(launch).toHaveAttribute('aria-expanded', 'true')
	await expect(page.getByText('Verify copy, links')).toBeVisible()
	await page.keyboard.press('Space')
	await expect(launch).toHaveAttribute('aria-expanded', 'false')
	expect(errors).toEqual([])
})
