import { expect, test } from '@playwright/test'

import { waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory } from './story'

// The HoverCard on UI SDK (docs/ui-sdk-migration/components/hover-card.md):
// what a user and assistive technology observe. Keyboard scenarios as data are
// in tests/conformance/hover-card.contract.ts.

const content = '[data-slot="hover-card-content"]'

test('a resting pointer opens the card below the link, focus stays; leaving closes it', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-hover-card--default')
	const link = page.getByRole('link', { name: '@hollis' })
	await link.hover()
	const card = page.locator(content)
	await expect(card).toBeVisible()
	await expect(page.locator('[data-readout="last"]')).toHaveText(
		'open by trigger-hover',
	)
	await expect(link).not.toBeFocused()
	await waitSettled(page, content)
	const [linkBox, cardBox] = [
		await link.boundingBox(),
		await card.boundingBox(),
	]
	expect(cardBox!.y).toBeCloseTo(linkBox!.y + linkBox!.height + 6, 0)
	await expect(card).toHaveAttribute('data-side', 'bottom')
	await page.mouse.move(900, 700)
	await waitGone(page, content)
	await expect(page.locator('[data-readout="last"]')).toHaveText(
		'closed by trigger-hover',
	)
	expect(errors).toEqual([])
})

test('the card is the raised popup surface with the level-3 shadow, unfolding on the moderate spring', async ({
	page,
}) => {
	await openStory(page, 'fluid-hover-card--open')
	await waitSettled(page, content)
	const style = await page.locator(content).evaluate((node) => {
		const s = getComputedStyle(node)
		// The 12px inset is the body's, inside the card's ScrollArea (root >
		// viewport > content).
		const body = node.firstElementChild?.firstElementChild?.firstElementChild
		return {
			shadow: s.boxShadow !== 'none',
			radius: s.borderTopLeftRadius,
			padding: body ? getComputedStyle(body).paddingTop : null,
			duration: s.transitionDuration,
		}
	})
	expect(style).toEqual({
		shadow: true,
		radius: '12px',
		padding: '12px',
		duration: '0.2s',
	})
})

test('keyboard focus opens the card after the delay; Tab moves into it; Escape closes and leaves focus on the link', async ({
	page,
}) => {
	await openStory(page, 'fluid-hover-card--default')
	await page.keyboard.press('Tab')
	const link = page.getByRole('link', { name: '@hollis' })
	await expect(link).toBeFocused()
	await expect(page.locator(content)).toBeVisible()
	await page.keyboard.press('Tab')
	await expect(page.getByRole('link', { name: 'Posts' })).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(page.locator(content)).toBeHidden()
	await expect(link).toBeFocused()
})

for (const side of ['top', 'left', 'right'] as const)
	test(`Sides: side="${side}" opens on that side of the link`, async ({
		page,
	}) => {
		await openStory(page, 'fluid-hover-card--sides', {}, { side })
		await page.getByRole('link', { name: '@hollis' }).hover()
		await expect(page.locator(content)).toHaveAttribute('data-side', side)
	})

test('Controller: one card shows each link payload', async ({ page }) => {
	await openStory(page, 'fluid-hover-card--controller')
	await page.getByRole('link', { name: 'Inès Moreau' }).hover()
	await expect(page.locator(content)).toHaveText(
		'Writes about forms and motion.',
	)
	await page.getByRole('link', { name: 'Hollis Grant' }).hover()
	await expect(page.locator(content)).toHaveText(
		'Design engineer on the payments team.',
	)
})

test('composed from the layers: the same link, open state and look as the pre-bound card', async ({
	page,
}) => {
	await openStory(page, 'fluid-hover-card--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const link = page.getByRole('link', { name, exact: true })
		await link.hover()
		const card = page.locator(content).filter({ hasText: `${name} preview` })
		await expect(card).toBeVisible()
		await waitSettled(page, content)
		expect(
			await card.evaluate((node) => getComputedStyle(node).borderTopLeftRadius),
		).toBe('12px')
		await page.mouse.move(900, 700)
		await waitGone(page, content)
	}
})
