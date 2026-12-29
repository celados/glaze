import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, settle, switchStory } from './story'

// Toggle and ToggleGroup on UI SDK (docs/ui-sdk-migration/components/toggle.md):
// the look and Glaze's layering. Keyboard, focus and ARIA are the conformance
// contract (tests/conformance/toggle.contract.ts).

const story = (name: string) => `fluid-toggle--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

/** The painted surface of a toggle (the button recipe's `::before`). */
const surface = (toggle: Locator) =>
	toggle.evaluate((node) => getComputedStyle(node, '::before').backgroundColor)
const ink = (toggle: Locator) =>
	toggle.evaluate((node) => getComputedStyle(node).color)

test.describe('Toggle', () => {
	test('pressed holds the selected tint under accent text; a press toggles it', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const pin = page.getByRole('button', { name: 'Pin' })
		const starred = page.getByRole('button', { name: 'Starred' })
		await expect(pin).toHaveAttribute('aria-pressed', 'false')
		await expect(starred).toHaveAttribute('aria-pressed', 'true')
		await page.mouse.move(0, 0)
		// Colors fade in 80ms: read them settled.
		await settle(pin)
		await settle(starred)
		expect(await surface(pin)).toBe('rgba(0, 0, 0, 0)')
		expect(await surface(starred)).not.toBe('rgba(0, 0, 0, 0)')
		const rest = { bg: await surface(pin), fg: await ink(pin) }
		const held = { bg: await surface(starred), fg: await ink(starred) }
		expect(held.fg).not.toBe(rest.fg)
		await pin.click()
		await expect(pin).toHaveAttribute('aria-pressed', 'true')
		await page.mouse.move(0, 0)
		await expect.poll(() => surface(pin)).toBe(held.bg)
		await pin.click()
		await expect(pin).toHaveAttribute('aria-pressed', 'false')
		done()
	})

	test('a glyph-only toggle is a square named by aria-label; the glyph is out of the name', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const favorite = page.getByRole('button', { name: 'Favorite' })
		const box = (await favorite.boundingBox())!
		expect(Math.round(box.width)).toBe(Math.round(box.height))
		await expect(favorite.locator('[data-slot="toggle-icon"]')).toHaveAttribute(
			'aria-hidden',
			'true',
		)
		await expect(page.getByRole('button', { name: 'Pin' })).toHaveAttribute(
			'data-has-icon',
			'',
		)
		done()
	})

	test('each accent tints the pressed toggle its own way', async ({ page }) => {
		const done = await open(page, 'toned')
		await page.mouse.move(0, 0)
		const colors = await Promise.all(
			['Brand', 'Danger', 'Success'].map((name) =>
				ink(page.getByRole('button', { name })),
			),
		)
		expect(new Set(colors).size).toBe(3)
		done()
	})

	test('secondary variant draws a filled tile at rest and keeps the brand tint while pressed', async ({
		page,
	}) => {
		const done = await open(page, 'secondary')
		await page.mouse.move(0, 0)
		const unpressed = page.getByRole('button', { name: 'Pin' })
		const pressed = page.getByRole('button', { name: 'Starred' })
		// Unpressed secondary tile carries a non-transparent fill (colors.tint).
		await settle(unpressed)
		expect(await surface(unpressed)).not.toBe('rgba(0, 0, 0, 0)')
		// In a branded secondary ToggleGroup, the pressed tile holds the brand softActive tint and accent text.
		const infoPressed = page.getByRole('button', {
			name: 'Subject first (info)',
		})
		const infoRest = page.getByRole('button', {
			name: 'Background first (info)',
		})
		await settle(infoRest)
		await settle(infoPressed)
		const restBg = await surface(infoRest)
		const restFg = await ink(infoRest)
		const pressedBg = await surface(infoPressed)
		const pressedFg = await ink(infoPressed)
		expect(pressedBg).not.toBe(restBg)
		expect(pressedFg).not.toBe(restFg)
		// Clicking the other option moves the pressed brand tint to it.
		await infoRest.click()
		await page.mouse.move(0, 0)
		await expect(infoRest).toHaveAttribute('aria-pressed', 'true')
		await expect(infoPressed).toHaveAttribute('aria-pressed', 'false')
		await expect.poll(() => surface(infoRest)).toBe(pressedBg)
		await expect.poll(() => ink(infoRest)).toBe(pressedFg)
		await expect.poll(() => surface(infoPressed)).toBe(restBg)
		// Neutral pressed tile still distinguishes itself by its ring.
		const pressedRing = await pressed.evaluate(
			(node) => getComputedStyle(node, '::before').boxShadow,
		)
		const restRing = await unpressed.evaluate(
			(node) => getComputedStyle(node, '::before').boxShadow,
		)
		expect(pressedRing).not.toBe(restRing)
		done()
	})

	test('disabled toggles are dimmed and never change', async ({ page }) => {
		const done = await open(page, 'disabled')
		const archive = page.getByRole('button', { name: 'Archive' })
		await expect(archive).toBeDisabled()
		expect(await archive.evaluate((n) => getComputedStyle(n).opacity)).toBe(
			'0.5',
		)
		const lock = page.getByRole('button', { name: 'Lock' })
		await expect(lock).toHaveAttribute('aria-disabled', 'true')
		await lock.focus()
		await page.keyboard.press('Space')
		await expect(lock).toHaveAttribute('aria-pressed', 'false')
		await expect(lock).toHaveAccessibleDescription(
			'Only owners can lock a thread.',
		)
		done()
	})

	test('controlled: the controller presses it from outside, the callback reports why', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const star = page.getByRole('button', { name: 'Star', exact: true })
		await page.getByRole('button', { name: 'Toggle from outside' }).click()
		await expect(star).toHaveAttribute('aria-pressed', 'true')
		await expect(page.locator('[data-readout="reason"]')).toHaveText(
			'imperative',
		)
		await star.click()
		await expect(star).toHaveAttribute('aria-pressed', 'false')
		await expect(page.locator('[data-readout="reason"]')).toHaveText('press')
		done()
	})

	test('a single group keeps one pressed with deselectable={false}', async ({
		page,
	}) => {
		const done = await open(page, 'group-single')
		const value = page.locator('[data-readout="value"]')
		await page.getByRole('button', { name: 'Center' }).click()
		await expect(value).toHaveText('center')
		await page.getByRole('button', { name: 'Center' }).click()
		await expect(value).toHaveText('center')
		await expect(page.getByRole('button', { name: 'Start' })).toHaveAttribute(
			'aria-pressed',
			'false',
		)
		done()
	})

	test('a multiple group adds to its value; the controller clears it', async ({
		page,
	}) => {
		const done = await open(page, 'group-multiple')
		const value = page.locator('[data-readout="value"]')
		await page.getByRole('button', { name: 'Italic' }).click()
		await expect(value).toHaveText('bold,italic')
		await page.getByRole('button', { name: 'Clear formatting' }).click()
		await expect(value).toHaveText('none')
		await expect(page.getByRole('button', { name: 'Bold' })).toHaveAttribute(
			'aria-pressed',
			'false',
		)
		done()
	})

	test('a vertical group stacks its toggles', async ({ page }) => {
		const done = await open(page, 'group-vertical')
		const pin = (await page.getByRole('button', { name: 'Pin' }).boundingBox())!
		const star = (await page
			.getByRole('button', { name: 'Star' })
			.boundingBox())!
		expect(star.y).toBeGreaterThan(pin.y + pin.height - 1)
		done()
	})

	test('right to left, a mirrored glyph flips', async ({ page }) => {
		const done = await open(page, 'rtl')
		const icon = page
			.getByRole('button', { name: 'Back' })
			.locator('[data-slot="toggle-icon"]')
		await expect(icon).toHaveAttribute('data-mirror', '')
		expect(await icon.evaluate((n) => getComputedStyle(n).transform)).toBe(
			'matrix(-1, 0, 0, 1, 0, 0)',
		)
		done()
	})

	test('composed from the layers: the same roles, names and pressed states as the pre-bound ones', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const prefix of ['Composed', 'Pre-bound']) {
			const pin = page.getByRole('button', { name: `${prefix} pin` })
			await expect(pin).toHaveAttribute('aria-pressed', 'false')
			await pin.click()
			await expect(pin).toHaveAttribute('aria-pressed', 'true')
			const group = page.getByRole('group', { name: `${prefix} view` })
			const list = group.getByRole('button', { name: 'List' })
			const grid = group.getByRole('button', { name: 'Grid' })
			await list.click()
			await expect(list).toHaveAttribute('aria-pressed', 'true')
			await page.keyboard.press('ArrowRight')
			await expect(grid).toBeFocused()
			await page.keyboard.press('Space')
			await expect(grid).toHaveAttribute('aria-pressed', 'true')
			await expect(list).toHaveAttribute('aria-pressed', 'false')
		}
		done()
	})

	test('unmounting leaves no toggle alive', async ({ page }) => {
		const done = await open(page, 'group-multiple')
		await skipOnDevServer(page)
		await page.getByRole('button', { name: 'Italic' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="toggle"]'),
			)
			await switchStory(page, story('group-multiple'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="toggle"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="toggle"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="toggle"]'))
			.toBe(0)
		done()
	})
})
