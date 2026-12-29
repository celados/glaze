import { expect, test } from '@playwright/test'

import { openStory } from './story'

const id = 'patterns-blocks-knockout-wheel--default'

test('the wheel names its champion and lists every match for screen readers', async ({
	page,
}) => {
	await openStory(page, id)
	await expect(
		page.getByRole('img', { name: /^Tournament wheel, won by / }),
	).toBeVisible()
	await expect(
		page.getByRole('list', { name: 'Final', exact: true }),
	).toHaveCount(1)
	await expect(
		page.getByRole('list', { name: 'Quarter-finals' }).getByRole('listitem'),
	).toHaveCount(4)
})

test('hovering a mark shows its match as a tooltip that names it', async ({
	page,
}) => {
	await openStory(page, id)
	const mark = page.locator('#storybook-root').getByRole('button').nth(3)
	const caption = await mark.getAttribute('aria-label')
	await mark.hover()
	await expect(page.getByRole('tooltip')).toHaveText(caption!)
	await page.mouse.move(2, 2)
	await expect(page.getByRole('tooltip')).toBeHidden()
})

test('arrow keys walk the wheel: down to a child, around a ring, up to the parent', async ({
	page,
}) => {
	await openStory(page, id)
	const marks = page.locator('#storybook-root').getByRole('button')
	await expect(marks.first()).toHaveAttribute('tabindex', '0')
	await marks.first().focus()
	await page.keyboard.press('ArrowDown')
	const child = await page.evaluate(() => document.activeElement?.id)
	expect(child).not.toBe(await marks.first().getAttribute('id'))
	await page.keyboard.press('ArrowRight')
	const peer = await page.evaluate(() => document.activeElement?.id)
	expect(peer).not.toBe(child)
	await page.keyboard.press('ArrowUp')
	await expect(marks.first()).toBeFocused()
	// The focused mark is the one Tab stop.
	await expect(
		page
			.locator('#storybook-root')
			.getByRole('button')
			.and(page.locator('[tabindex="0"]')),
	).toHaveCount(1)
})
