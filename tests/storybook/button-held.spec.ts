import { expect, test, type Locator } from '@playwright/test'

import { collectErrors, openStory, settle } from './story'

// A button's surface is its `::before`; the fill is what the state decides.
const fill = (button: Locator) =>
	button.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)

test('a loading button holds its rest fill under the pointer; a button with an open popup holds the pressed look, a dialog trigger does not', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-button--held-states')
	const get = (key: string) => page.locator(`[data-key="${key}"]`)
	const busy = get('busy')
	const menuOpen = get('menu-open')
	const menuClosed = get('menu-closed')
	const dialogOpen = get('dialog-open')

	const rest = await fill(menuClosed)
	// The pressed fill of the tertiary variant, from a real press.
	await menuClosed.hover()
	await page.mouse.down()
	await settle(menuClosed)
	const pressed = await fill(menuClosed)
	expect(pressed).not.toBe(rest)
	await page.mouse.up()
	await page.mouse.move(0, 0)

	// Loading: hover and press change nothing.
	const busyRest = await fill(busy)
	await busy.hover()
	await settle(busy)
	expect(await fill(busy)).toBe(busyRest)
	await page.mouse.down()
	await settle(busy)
	expect(await fill(busy)).toBe(busyRest)
	await page.mouse.up()
	await page.mouse.move(0, 0)

	// An open menu trigger rests in the pressed fill; a closed one and a dialog
	// trigger rest as usual.
	await settle(menuOpen)
	await settle(menuClosed)
	expect(await fill(menuOpen)).toBe(pressed)
	expect(await fill(dialogOpen)).toBe(rest)
	expect(await fill(menuClosed)).toBe(rest)
	expect(errors).toEqual([])
})
