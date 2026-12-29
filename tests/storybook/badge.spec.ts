import { expect, test, type Locator } from '@playwright/test'

import { collectErrors, openStory } from './story'

const style = (locator: Locator, property: string) =>
	locator.evaluate(
		(el, name) => getComputedStyle(el).getPropertyValue(name),
		property,
	)

test('ghost: the dot and the label alone, no outline, no side padding, no fill', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-badge--ghost')
	const badge = page.locator('[data-testid="ghost-badges"] > span').first()
	expect(await style(badge, 'padding-left')).toBe('0px')
	expect(await style(badge, 'padding-right')).toBe('0px')
	expect(await style(badge, 'border-top-width')).toBe('0px')
	expect(await style(badge, 'background-color')).toBe('rgba(0, 0, 0, 0)')
	// The dot is the first child and is drawn.
	const dot = badge.locator('> span').first()
	expect(
		await dot.evaluate((el) => el.getBoundingClientRect().width),
	).toBeGreaterThan(0)
	expect(await style(dot, 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
	// The label takes the surrounding (muted) text color, not the foreground.
	const row = page.locator('[data-testid="ghost-badges"]')
	expect(await style(badge, 'color')).toBe(await style(row, 'color'))
	expect(await style(row, 'color')).toBe('rgb(115, 115, 115)')
	expect(errors).toEqual([])
})

test('accent: the tint and the dot come from the app accent, the text stays ink', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-badge--accent')
	const badge = (key: string) =>
		page.locator(`[data-testid="accent-badges"] [data-key="${key}"]`)
	// FF's accent is #6B97FF unless a brand sets it: a 15% tint of it, so the
	// fill leans blue where the neutral badge's is gray.
	const channels = (value: string) =>
		value
			.match(/[\d.]+/g)!
			.slice(0, 3)
			.map(Number)
	const [r, , b] = channels(await style(badge('solid'), 'background-color'))
	expect(b! - r!).toBeGreaterThan(0.05)
	for (const key of ['dot', 'ghost'])
		expect(
			await style(badge(key).locator('> span').first(), 'background-color'),
		).toBe('rgb(107, 151, 255)')
	expect(await style(badge('solid'), 'color')).toBe('rgb(23, 23, 23)')
	expect(errors).toEqual([])
})

test('truncation: a badge in a narrow box shrinks to it and ends its label in an ellipsis', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-badge--truncated')
	for (const variant of ['solid', 'dot', 'ghost']) {
		const row = page.locator(`[data-row="${variant}"]`)
		const badge = row.locator('> span')
		const label = badge.locator('> span').last()
		expect(await style(badge, 'max-width')).toBe('100%')
		expect(await style(label, 'text-overflow')).toBe('ellipsis')
		expect(await style(label, 'overflow-x')).toBe('clip')
		const [b, r] = await Promise.all([badge.boundingBox(), row.boundingBox()])
		expect(b!.width).toBeLessThanOrEqual(r!.width + 0.5)
		expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
			true,
		)
	}
	expect(errors).toEqual([])
})

test('wrap: long labels wrap onto multiple lines within narrow boxes while single-line height stays identical', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-badge--wrapped')

	const sentenceRow = page.locator('[data-case="sentence"]')
	const sentence = sentenceRow.locator('[data-key="sentence"]')
	const [sb, sr] = await Promise.all([
		sentence.boundingBox(),
		sentenceRow.boundingBox(),
	])
	expect(sb!.width).toBeLessThanOrEqual(sr!.width + 0.5)
	expect(sb!.height).toBeGreaterThan(24)
	expect(await style(sentence, 'white-space')).toBe('normal')
	expect(await style(sentence, 'text-align')).toBe('start')

	for (const variant of ['solid', 'dot', 'ghost']) {
		const row = page.locator(`[data-case="${variant}"]`)
		const badge = row.locator(`[data-key="${variant}"]`)
		const label = badge.locator('> span').last()
		const [b, r] = await Promise.all([badge.boundingBox(), row.boundingBox()])
		expect(b!.width, variant).toBeLessThanOrEqual(r!.width + 0.5)
		expect(b!.height, variant).toBeGreaterThan(24)
		expect(
			await label.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
			`${variant} no horizontal clip`,
		).toBe(true)
	}

	// Single-line wrapped badge keeps the exact 24px height of the default badge.
	const singlePlain = await page
		.locator('[data-key="single-plain"]')
		.boundingBox()
	const singleWrap = await page
		.locator('[data-key="single-wrap"]')
		.boundingBox()
	expect(Math.round(singleWrap!.height)).toBe(Math.round(singlePlain!.height))

	expect(errors).toEqual([])
})
