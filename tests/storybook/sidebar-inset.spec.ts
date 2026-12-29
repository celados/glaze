import { expect, test, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// #340: the inset card (surface2 ground, shadow, radius, 8px margins) is a
// desktop frame. Below the provider's `mobileBreakpoint` the rail is a drawer
// and `SidebarInset` is the plain full-bleed main; at and above it the card
// is unchanged.
const story = 'patterns-blocks-sidebar--inset-breakpoint'
const phone = { width: 390, height: 844 }
const desktop = { width: 1440, height: 900 }

const frame = (page: Page) =>
	page.getByTestId('inset').evaluate((main) => {
		const style = getComputedStyle(main)
		// The ground a plain main shows: the page's background token, which
		// the preview's root paints.
		const ground = getComputedStyle(document.documentElement).backgroundColor
		return {
			margin: [
				style.marginTop,
				style.marginRight,
				style.marginBottom,
				style.marginLeft,
			].join(' '),
			radius: style.borderTopLeftRadius,
			shadow: style.boxShadow,
			plainGround: style.backgroundColor === ground,
			width: main.getBoundingClientRect().width,
		}
	})

for (const mobileBreakpoint of [640, 768, 900, 1024, 1280]) {
	for (const side of ['left', 'right'] as const) {
		const args = { mobileBreakpoint: String(mobileBreakpoint), side }

		test(`inset fills a phone below ${mobileBreakpoint}px (${side})`, async ({
			page,
		}) => {
			const errors = collectErrors(page)
			await page.setViewportSize(phone)
			await openStory(page, story, {}, args)
			await expect
				.poll(() => frame(page))
				.toEqual({
					margin: '0px 0px 0px 0px',
					radius: '0px',
					shadow: 'none',
					plainGround: true,
					width: phone.width,
				})
			expect(errors).toEqual([])
		})

		test(`inset stays a card on desktop at ${mobileBreakpoint}px (${side})`, async ({
			page,
		}) => {
			await page.setViewportSize(desktop)
			await openStory(page, story, {}, args)
			// The rail's side is flush (the rail is the gap); the other is 8px.
			const margin = side === 'left' ? '8px 8px 8px 0px' : '8px 0px 8px 8px'
			await expect.poll(async () => (await frame(page)).margin).toBe(margin)
			const card = await frame(page)
			expect(card.radius).not.toBe('0px')
			expect(card.shadow).not.toBe('none')
			expect(card.plainGround).toBe(false)
		})
	}
}
