import { expect, test } from '@playwright/test'

import { collectErrors, openStory, settle } from './story'

test('surface="raised" gives standalone cards fill, shadow2 elevation, panel radius and padding without double-padding parts', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-card--raised')

	const readBox = (key: string) =>
		page.locator(`[data-key="${key}"]`).evaluate((el) => {
			const cs = getComputedStyle(el)
			return {
				backgroundColor: cs.backgroundColor,
				boxShadow: cs.boxShadow,
				borderRadius: parseFloat(cs.borderTopLeftRadius),
				paddingTop: parseFloat(cs.paddingTop),
				paddingRight: parseFloat(cs.paddingRight),
				paddingBottom: parseFloat(cs.paddingBottom),
				paddingLeft: parseFloat(cs.paddingLeft),
				rowGap: parseFloat(cs.rowGap),
			}
		})

	const freeform = await readBox('freeform-stat')
	expect(freeform.backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
	expect(freeform.boxShadow).not.toBe('none')
	expect(freeform.borderRadius).toBe(16)
	expect(freeform.paddingTop).toBe(16)
	expect(freeform.paddingRight).toBe(16)
	expect(freeform.paddingBottom).toBe(16)
	expect(freeform.paddingLeft).toBe(16)
	expect(freeform.rowGap).toBe(12)

	const compact = await readBox('compact-tile')
	expect(compact.paddingTop).toBe(12)
	expect(compact.paddingLeft).toBe(12)
	expect(compact.rowGap).toBe(10)

	// Structured parts inside surface="raised" drop their redundant outer padding.
	for (const part of [
		'structured-header',
		'structured-content',
		'structured-footer',
	]) {
		const p = await readBox(part)
		expect(p.paddingTop, `${part} paddingTop`).toBe(0)
		expect(p.paddingLeft, `${part} paddingLeft`).toBe(0)
		expect(p.paddingRight, `${part} paddingRight`).toBe(0)
	}

	// Interactive raised tile keeps its elevation shadow at rest and on hover.
	const interactive = page.locator('[data-key="interactive-raised"]')
	const restShadow = await interactive.evaluate(
		(el) => getComputedStyle(el).boxShadow,
	)
	expect(restShadow).not.toBe('none')
	await interactive.hover()
	await settle(interactive)
	const hoverShadow = await interactive.evaluate(
		(el) => getComputedStyle(el).boxShadow,
	)
	expect(hoverShadow).not.toBe(restShadow)
	expect(hoverShadow).not.toBe('none')

	expect(errors).toEqual([])
})

test('inline media balances the tile against the frame and only tints when the card has no hover fill', async ({
	page,
}) => {
	const errors = collectErrors(page)
	const row = (key: string) => page.locator(`[data-key="${key}"]`)
	const media = (key: string) => row(key).getByTestId('media')
	const paint = (key: string) =>
		media(key).evaluate((tile) => ({
			background: getComputedStyle(tile).backgroundColor,
			icon: getComputedStyle(tile.querySelector('svg')!).color,
		}))
	for (const size of ['default', 'compact']) {
		await openStory(page, 'fluid-card--inline-media', { size })
		await expect(row('info')).toHaveCSS('padding-inline-start', '14px')
		await expect(row('open')).toHaveCSS('padding-inline-start', '14px')
		await expect(row('text')).toHaveCSS(
			'padding-inline-start',
			size === 'compact' ? '12px' : '16px',
		)
		const accent = await paint('info')
		expect(accent.icon).toBe('rgb(107, 151, 255)')
		expect(accent.background).toBe(
			await page.evaluate(() => {
				const probe = document.createElement('div')
				probe.style.backgroundColor =
					'color-mix(in oklab, #6B97FF 16%, transparent)'
				document.body.append(probe)
				const result = getComputedStyle(probe).backgroundColor
				probe.remove()
				return result
			}),
		)
		const standalone = await paint('open')
		await row('open').hover()
		await settle(row('open'))
		expect(await paint('open')).toEqual(standalone)

		await openStory(page, 'fluid-card--framed-media', { size })
		await expect(row('group-hover')).toHaveCSS('padding-inline-start', '13px')
		const neutral = await paint('neutral')
		expect(neutral.background).not.toBe(accent.background)
		expect(neutral.icon).not.toBe(accent.icon)
		expect(standalone).toEqual(neutral)
		await row('group-hover').hover()
		await settle(row('group-hover'))
		expect(await paint('group-hover')).toEqual(neutral)
		expect(await paint('disabled')).toEqual(accent)
		expect(await paint('no-hover')).toEqual(accent)
	}
	await openStory(page, 'fluid-card--inline-media', { brand: 'violet' })
	await expect(media('info').locator('svg')).toHaveCSS(
		'color',
		'rgb(110, 86, 207)',
	)
	expect(errors).toEqual([])
})
