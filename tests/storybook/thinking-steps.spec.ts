import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// ThinkingSteps `running` and Header `meta` (docs/fluid-port/thinking-steps.md).

test.describe('ThinkingSteps', () => {
	test('running shimmers the header and opens the list; ending closes it and meta shows', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'fluid-thinkingsteps--running')
		const header = page.getByRole('button', { name: 'Thinking' })
		const label = header.getByText('Thinking', { exact: true }).last()
		await expect(header).toHaveAttribute('aria-expanded', 'true')
		// Retried: under load the shimmer lands a frame after the story is ready.
		await expect(label).not.toHaveCSS('animation-name', 'none')
		await page.getByRole('button', { name: 'Finish' }).click()
		const done = page.getByRole('button', { name: /^Thought/ })
		await expect(done).toHaveAttribute('aria-expanded', 'false')
		const meta = done.getByText('2.4s')
		await expect(meta).toBeVisible()
		expect(
			await meta.evaluate((node) => getComputedStyle(node).fontVariantNumeric),
		).toContain('tabular-nums')
		expect(
			await done
				.getByText('Thought', { exact: true })
				.last()
				.evaluate((node) => getComputedStyle(node).animationName),
		).toBe('none')
		expect(errors).toEqual([])
	})

	test("the reader's own toggle wins over running", async ({ page }) => {
		await openStory(page, 'fluid-thinkingsteps--running')
		await page.getByRole('button', { name: 'Finish' }).click()
		const header = page.getByRole('button', { name: /^Thought/ })
		await expect(header).toHaveAttribute('aria-expanded', 'false')
		await header.click()
		await expect(header).toHaveAttribute('aria-expanded', 'true')
		// A new run neither closes nor re-opens what the reader chose.
		await page.getByRole('button', { name: 'Restart' }).click()
		await expect(
			page.getByRole('button', { name: 'Thinking' }),
		).toHaveAttribute('aria-expanded', 'true')
		await page.getByRole('button', { name: 'Thinking' }).click()
		await page.getByRole('button', { name: 'Finish' }).click()
		await expect(
			page.getByRole('button', { name: /^Thought/ }),
		).toHaveAttribute('aria-expanded', 'false')
		await page.getByRole('button', { name: 'Restart' }).click()
		await expect(
			page.getByRole('button', { name: 'Thinking' }),
		).toHaveAttribute('aria-expanded', 'false')
	})

	test('steps: meta after the label, error in the danger color, upcoming muted and quiet', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'fluid-thinkingsteps--reasoning-tools-and-plans')
		const css = (locator: import('@playwright/test').Locator, name: string) =>
			locator.evaluate(
				(node, property) => getComputedStyle(node).getPropertyValue(property),
				name,
			)
		const step = (key: string) => page.locator(`[data-step="${key}"]`)
		const label = (key: string, text: string) =>
			step(key).getByText(text, { exact: true })
		// meta: muted, tabular, on the label's baseline after it.
		const meta = step('meta').getByText('0.4s')
		await expect(meta).toBeVisible()
		expect(await css(meta, 'color')).toBe('rgb(115, 115, 115)')
		expect(await css(meta, 'font-variant-numeric')).toContain('tabular-nums')
		const [labelBox, metaBox] = await Promise.all([
			label('meta', 'Searched the docs').boundingBox(),
			meta.boundingBox(),
		])
		expect(metaBox!.x).toBeGreaterThan(labelBox!.x + labelBox!.width)
		expect(Math.abs(metaBox!.y - labelBox!.y)).toBeLessThan(1)
		// error: the label and the glyph leave the foreground for the danger red.
		const complete = await css(
			label('complete', 'Replace the imports'),
			'color',
		)
		const failed = label('error', 'Failed to run pnpm lint')
		const red = await css(failed, 'color')
		expect(red).not.toBe(complete)
		const [r, g] = red.match(/[\d.]+/g)!.map(Number)
		expect(r!).toBeGreaterThan(g! + 50)
		expect(await css(step('error').locator('svg').first(), 'color')).toBe(red)
		// upcoming: shown, muted, at the normal weight, its glyph at 60%.
		const waiting = label('upcoming', 'Run the type checker')
		await expect(waiting).toBeVisible()
		expect(await css(waiting, 'color')).toBe('rgb(115, 115, 115)')
		expect(
			await css(
				label('complete', 'Replace the imports'),
				'font-variation-settings',
			),
		).not.toBe(await css(waiting, 'font-variation-settings'))
		expect(await css(step('upcoming').locator('svg').first(), 'opacity')).toBe(
			'0.6',
		)
		expect(errors).toEqual([])
	})
})
