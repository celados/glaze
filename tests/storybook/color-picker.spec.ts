import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { waitSettled } from './popup-frames'
import { collectErrors, openStory, switchStory } from './story'

// Color Picker on UI SDK (docs/ui-sdk-migration/components/color-picker.md):
// the square, the rails, the field, presets, spaces, forms and Glaze's
// layering. Keyboard and ARIA are the conformance contract
// (tests/conformance/color-picker.contract.ts).

const story = (name: string) => `fluid-color-picker--${name}`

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

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)
const style = (locator: Locator, property: string) =>
	locator.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), property)
const box = async (locator: Locator) => (await locator.boundingBox())!

test.describe('ColorPicker', () => {
	test('a press on the square moves the color there and commits when it lifts', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const area = await box(page.locator('[data-slot="color-picker-area"]'))
		await page.mouse.move(area.x + 4, area.y + area.height - 4)
		await page.mouse.down()
		await expect(readout(page, 'reason')).toHaveText('track-press')
		await expect(readout(page, 'commit')).toHaveText('none')
		await page.mouse.up()
		await expect(readout(page, 'commit')).toContainText('track-press')
		// Near the bottom-left corner: almost black.
		const value = await readout(page, 'value').textContent()
		expect(Number.parseInt(value!.slice(1, 3), 16)).toBeLessThan(24)
		await expect(
			page.getByRole('slider', { name: 'Saturation and brightness' }),
		).toBeFocused()
		done()
	})

	test('a drag along the hue rail follows the pointer and commits once', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const commits: string[] = []
		const rail = await box(
			page.locator('[data-slot="color-picker-slider"][data-channel="hue"]'),
		)
		const thumb = await box(page.getByRole('slider', { name: 'Hue' }))
		const y = thumb.y + thumb.height / 2
		await page.mouse.move(thumb.x + thumb.width / 2, y)
		await page.mouse.down()
		await page.mouse.move(rail.x + rail.width * 0.1, y, { steps: 6 })
		await expect(readout(page, 'reason')).toHaveText('drag')
		commits.push((await readout(page, 'commit').textContent())!)
		await page.mouse.up()
		await expect(readout(page, 'commit')).toContainText('drag')
		expect(commits).toEqual(['none'])
		await expect(page.getByRole('slider', { name: 'Hue' })).toHaveAttribute(
			'aria-valuenow',
			/^(2\d|3\d|4\d)$/,
		)
		done()
	})

	test('the field reads any CSS color on Enter; text that is not a color goes back', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const input = page.getByRole('textbox', { name: 'Hex' })
		await input.fill('rebeccapurple')
		await input.press('Enter')
		await expect(input).toHaveValue('#663399')
		await expect(readout(page, 'value')).toHaveText('#663399')
		await expect(readout(page, 'reason')).toHaveText('input-commit')
		await input.fill('not a color')
		await input.press('Enter')
		await expect(input).toHaveValue('#663399')
		done()
	})

	test('the thumbs fill with the color; nothing clips a thumb; a press grows it', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const thumb = page.locator('[data-slot="color-picker-area-thumb"]')
		expect(await style(thumb, 'background-image')).toContain(
			'rgb(107, 151, 255)',
		)
		const area = await box(page.locator('[data-slot="color-picker-area"]'))
		await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2)
		await page.mouse.down()
		await expect.poll(() => style(thumb, 'scale')).toBe('1.15')
		await page.mouse.up()
		await expect.poll(() => style(thumb, 'scale')).toBe('1')
		expect(
			await style(page.locator('[data-slot="color-picker-area"]'), 'overflow'),
		).toBe('visible')
		await thumb.focus()
		await page.keyboard.press('ArrowUp')
		expect(await style(thumb, 'outline-style')).toBe('solid')
		done()
	})

	test('alpha: a rail over the checkerboard and a percent field; the value keeps its alpha', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const alpha = page.getByRole('slider', { name: 'Alpha' })
		await expect(alpha).toBeVisible()
		expect(
			await page
				.locator('[data-slot="color-picker-slider"][data-channel="alpha"]')
				.evaluate((n) => getComputedStyle(n, '::before').backgroundImage),
		).toContain('conic-gradient')
		await alpha.focus()
		await page.keyboard.press('Home')
		await expect(readout(page, 'value')).toHaveText('#6b97ff00')
		const percent = page.getByRole('spinbutton', { name: 'Alpha' })
		await expect(percent).toHaveValue('0')
		await percent.fill('50')
		await percent.press('Enter')
		await expect(readout(page, 'value')).toHaveText('#6b97ff80')
		await expect(alpha).toHaveAttribute('aria-valuenow', '50')
		done()
	})

	test('a thumb at either end stays on its rail', async ({ page }) => {
		const done = await open(page, 'default')
		const alpha = page.getByRole('slider', { name: 'Alpha' })
		const rail = page.locator(
			'[data-slot="color-picker-slider"][data-channel="alpha"]',
		)
		const visible = await rail.evaluate((n) => {
			const r = n.getBoundingClientRect()
			const before = getComputedStyle(n, '::before')
			return {
				left: r.left + Number.parseFloat(before.left),
				right: r.right - Number.parseFloat(before.right),
			}
		})
		await alpha.focus()
		for (const key of ['End', 'Home']) {
			await page.keyboard.press(key)
			const t = await box(alpha)
			expect(t.x).toBeGreaterThanOrEqual(visible.left - 0.5)
			expect(t.x + t.width).toBeLessThanOrEqual(visible.right + 0.5)
		}
		done()
	})

	test('the format menu writes the color again in the chosen format', async ({
		page,
	}) => {
		const done = await open(page, 'formats')
		const group = page.getByRole('group', { name: 'Formatted color' })
		const trigger = group.getByRole('button', { name: 'Format HEX' })
		await trigger.click()
		await page.getByRole('menuitemradio', { name: 'HSL' }).click()
		await expect(readout(page, 'format')).toHaveText('hsl')
		await expect(readout(page, 'value')).toHaveText(/^hsl\(/)
		await expect(group.getByRole('textbox', { name: 'HSL' })).toHaveValue(
			/^hsl\(/,
		)
		await expect(
			group.getByRole('button', { name: 'Format HSL' }),
		).toBeVisible()
		// One format: no menu.
		await open(page, 'compact')
		await expect(
			page
				.getByRole('group', { name: 'Hex only' })
				.getByRole('button', { name: /^Format/ }),
		).toHaveCount(0)
		done()
	})

	test('a preset picks its color and is selected; the selected one is ringed', async ({
		page,
	}) => {
		const done = await open(page, 'swatches')
		const red = page.getByRole('option', { name: 'vivid red' })
		const band = () =>
			red.evaluate((n) => getComputedStyle(n, '::before').opacity)
		expect(await band()).toBe('0')
		await red.click()
		await expect(readout(page, 'value')).toHaveText('#ef4444')
		await expect(red).toHaveAttribute('aria-selected', 'true')
		await page.mouse.move(0, 0)
		await expect.poll(band).toBe('1')
		done()
	})

	test('OKLCH paints its square on a canvas; HSL draws gradients', async ({
		page,
	}) => {
		const done = await open(page, 'spaces')
		const [hsl, oklch] = [0, 1].map((n) =>
			page.locator('[data-slot="color-picker"]').nth(n),
		)
		await expect(hsl.locator('canvas')).toHaveCount(0)
		await expect(oklch.locator('canvas')).toHaveCount(1)
		await expect(oklch.getByRole('textbox', { name: 'OKLCH' })).toHaveValue(
			/^oklch\(/,
		)
		done()
	})

	test('disabled dims and changes nothing; read-only keeps its color under keys', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const disabled = page.locator('[data-slot="color-picker"]').first()
		expect(await style(disabled, 'opacity')).toBe('0.5')
		const readOnly = page.getByRole('group', { name: 'Read-only color' })
		const hue = readOnly.getByRole('slider', { name: 'Hue' })
		const before = await hue.getAttribute('aria-valuenow')
		await hue.focus()
		await page.keyboard.press('ArrowRight')
		await expect(hue).toHaveAttribute('aria-valuenow', before!)
		await expect(readOnly.getByRole('textbox')).toHaveValue('#6366f1')
		done()
	})

	test('the eyedropper hides where the browser cannot pick from the screen', async ({
		page,
	}) => {
		await page.addInitScript(() => {
			delete (window as { EyeDropper?: unknown }).EyeDropper
		})
		const done = await open(page, 'default')
		await expect(
			page.locator('[data-slot="color-picker-eye-dropper"]'),
		).toHaveAttribute('data-unsupported', '')
		await expect(
			page.getByRole('button', { name: 'Pick from screen' }),
		).toBeHidden()
		done()
	})

	test('a form submits the color under its name; Reset restores it', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		await page.getByRole('option', { name: 'blue' }).click()
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(readout(page, 'submitted')).toHaveText('accent=#0ea5e9')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(page.getByRole('textbox', { name: 'Hex' })).toHaveValue(
			'#ec4899',
		)
		await expect(page.getByRole('group', { name: 'Accent' })).toBeVisible()
		done()
	})

	test('a controller sets the color from outside', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Use rebeccapurple' }).click()
		await expect(readout(page, 'value')).toHaveText('#663399')
		done()
	})

	test('a row of presets and a custom swatch: the popover edits the value, the swatch rings while custom', async ({
		page,
	}) => {
		const done = await open(page, 'swatch-row')
		const custom = page.getByRole('button', { name: 'Custom color' })
		await expect(custom).toHaveAttribute('data-selected', '')
		await page.getByRole('button', { name: '#ef4444' }).click()
		await expect(readout(page, 'value')).toHaveText('#ef4444')
		await expect(custom).not.toHaveAttribute('data-selected', '')
		await expect(page.getByRole('button', { name: '#ef4444' })).toHaveAttribute(
			'aria-pressed',
			'true',
		)
		await custom.click()
		const dialog = page.getByRole('dialog')
		await expect(dialog).toBeVisible()
		await expect(dialog).toHaveAttribute('data-presentation', 'popover')
		await expect(
			dialog.getByRole('slider', { name: 'Saturation and brightness' }),
		).toBeFocused()
		const hex = dialog.getByRole('textbox', { name: 'Hex' })
		await hex.fill('#123456')
		await hex.press('Enter')
		await expect(readout(page, 'value')).toHaveText('#123456')
		await page.keyboard.press('Escape')
		await expect(dialog).toBeHidden()
		await expect(custom).toBeFocused()
		await expect(custom).toHaveAttribute('data-selected', '')
		done()
	})

	test('the field trigger shows the label, the tile and the hex', async ({
		page,
	}) => {
		const done = await open(page, 'popover')
		const trigger = page.getByRole('button', { name: /^Fill/ })
		await expect(trigger).toContainText('6B97FF')
		await trigger.click()
		const dialog = page.getByRole('dialog')
		const hue = dialog.getByRole('slider', { name: 'Hue' })
		await hue.focus()
		await page.keyboard.press('Home')
		await expect(trigger).toContainText('FF6B6B')
		done()
	})

	test('removable trigger: the X removes without opening; the panel lines up with the field', async ({
		page,
	}) => {
		const done = await open(page, 'removable')
		const trigger = page.getByRole('button', { name: /^Fill/ })
		const remove = page.getByRole('button', { name: 'Remove color' })
		const field = page.locator('span:has(> button[aria-label="Remove color"])')
		await trigger.click()
		const dialog = page.getByRole('dialog')
		await expect(dialog).toBeVisible()
		// The panel anchors to the field's edge, not the open segment's.
		const fieldX = (await box(field)).x
		await expect
			.poll(async () => Math.abs((await box(dialog)).x - fieldX))
			.toBeLessThan(1)
		await page.keyboard.press('Escape')
		await expect(dialog).toBeHidden()
		await remove.click()
		await expect(readout(page, 'value')).toHaveText('No fill')
		await expect(dialog).toBeHidden()
		await expect(trigger).toBeHidden()
		await page.getByRole('button', { name: '+ Add fill' }).click()
		await expect(readout(page, 'value')).toHaveText('#6B97FF')
		done()
	})

	test('defaultFormatOpen opens the format menu at first', async ({ page }) => {
		const done = await open(page, 'format-open')
		await expect(page.getByRole('menuitemradio', { name: 'HEX' })).toBeVisible()
		await page.getByRole('menuitemradio', { name: 'RGB' }).click()
		await expect(page.getByRole('menu')).toBeHidden()
		await expect(page.getByRole('button', { name: 'Format RGB' })).toBeVisible()
		done()
	})

	test('disabled popover triggers do not open', async ({ page }) => {
		const done = await open(page, 'popover-disabled')
		await expect(page.getByRole('button', { name: /^Fill/ })).toBeDisabled()
		await expect(
			page.getByRole('button', { name: 'Disabled custom color' }),
		).toBeDisabled()
		done()
	})

	test('composed from the layers: a popover from a swatch edits like the pre-bound one', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const [name, hex] of [
			['Composed color', 'Composed hex'],
			['Pre-bound color', 'Pre-bound hex'],
		] as const) {
			await page.getByRole('button', { name }).click()
			const dialog = page.getByRole('dialog')
			await expect(dialog).toBeVisible()
			const hue = dialog.getByRole('slider', { name: 'Hue' })
			await hue.focus()
			await page.keyboard.press('Home')
			await expect(hue).toHaveAttribute('aria-valuenow', '0')
			await expect(dialog.getByRole('textbox', { name: hex })).toHaveValue(
				'#c52222',
			)
			await page.keyboard.press('Escape')
			await expect(dialog).toBeHidden()
			expect(
				await style(page.getByRole('button', { name }), 'background-image'),
			).toContain('rgb(197, 34, 34)')
		}
		done()
	})

	test('unmounting leaves no color picker alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		await page.getByRole('slider', { name: 'Hue' }).focus()
		await page.keyboard.press('ArrowRight')
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="color-picker"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="color-picker"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="color-picker"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="color-picker"]'))
			.toBe(0)
		done()
	})
})

test.describe('ColorPickerPopover on a small touch screen', () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	})

	test('presents as a sheet; a drag on the square edits the color and keeps the sheet open', async ({
		page,
	}) => {
		const done = await open(page, 'popover')
		await page.getByRole('button', { name: /^Fill/ }).tap()
		const dialog = page.getByRole('dialog')
		await expect(dialog).toHaveAttribute('data-presentation', 'sheet')
		await expect(dialog).toBeVisible()
		await waitSettled(page, '[data-slot="popover-content"]')
		const area = await box(dialog.locator('[data-slot="color-picker-area"]'))
		const cdp = await page.context().newCDPSession(page)
		const x = area.x + area.width / 2
		const y0 = area.y + 8
		const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
			cdp.send('Input.dispatchTouchEvent', {
				type,
				touchPoints: y === undefined ? [] : [{ x, y }],
			})
		await touch('touchStart', y0)
		for (let i = 1; i <= 10; i++) await touch('touchMove', y0 + i * 12)
		await touch('touchEnd')
		await expect(readout(page, 'value')).not.toHaveText('#6B97FF')
		await expect(dialog).toBeVisible()
		done()
	})
})
