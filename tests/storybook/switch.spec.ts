import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Switch on UI SDK (docs/ui-sdk-migration/components/switch.md): the look, motion
// and Glaze's layering. Keyboard, focus and ARIA are the conformance contract
// (tests/conformance/switch.contract.ts). Everything reads what a user or
// assistive technology observes (role, ARIA, focus, computed style, geometry)
// or UI SDK's documented attributes (data-slot, data-checked).

const story = (name: string) => `fluid-switch--${name}`

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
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

const thumbOf = (control: Locator) =>
	control.locator('[data-slot="switch-thumb"]')

/** The thumb's box relative to its track, in px. */
const thumbBox = (control: Locator) =>
	thumbOf(control).evaluate((thumb) => {
		const track = thumb.parentElement!.getBoundingClientRect()
		const box = thumb.getBoundingClientRect()
		return {
			x: Math.round(box.left - track.left),
			y: Math.round(box.top - track.top),
			width: Math.round(box.width),
			height: Math.round(box.height),
		}
	})

const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)

/**
 * Drags from `fromX` to `toX` (px from the track's left) in steps of 4px or
 * less, and returns the thumb's inline travel just before the release: empty
 * when no drag started.
 */
async function drag(page: Page, control: Locator, fromX: number, toX: number) {
	const box = (await control.boundingBox())!
	const y = box.y + box.height / 2
	await page.mouse.move(box.x + fromX, y)
	await page.mouse.down()
	const steps = Math.max(1, Math.ceil(Math.abs(toX - fromX) / 4))
	for (let i = 1; i <= steps; i++)
		await page.mouse.move(box.x + fromX + ((toX - fromX) * i) / steps, y)
	const travel = await thumbOf(control).evaluate(
		(thumb) => (thumb as HTMLElement).style.translate,
	)
	await page.mouse.up()
	return travel
}

test.describe('Switch', () => {
	test('FF Basic: the whole row toggles a controlled switch, and the label lights up', async ({
		page,
	}) => {
		const done = await open(page, 'basic')
		const control = page.getByRole('switch', { name: 'Notifications' })
		const label = page.getByText('Notifications', { exact: true })
		const muted = await css(label, 'color')
		await label.click()
		await expect(control).toHaveAttribute('aria-checked', 'true')
		await expect.poll(() => css(label, 'color')).not.toBe(muted)
		// The row's padding is part of the target too.
		const row = page.locator('label', { has: control })
		const box = (await row.boundingBox())!
		await page.mouse.click(box.x + box.width - 2, box.y + 2)
		await expect(control).toHaveAttribute('aria-checked', 'false')
		done()
	})

	test('FF Disabled: faded, out of reach, never toggles', async ({ page }) => {
		const done = await open(page, 'disabled')
		const control = page.getByRole('switch', { name: 'Disabled option' })
		await expect(control).toBeDisabled()
		const row = page.locator('label', { has: control })
		expect(await css(row, 'opacity')).toBe('0.5')
		await page.getByText('Disabled option').click({ force: true })
		await expect(control).toHaveAttribute('aria-checked', 'false')
		done()
	})

	test('the thumb rests 2px in, travels to the far side, and the track takes the on color', async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
		const bluetooth = page.getByRole('switch', { name: 'Bluetooth' })
		expect(await thumbBox(wifi)).toEqual({ x: 2, y: 2, width: 16, height: 16 })
		expect(await thumbBox(bluetooth)).toEqual({
			x: 16,
			y: 2,
			width: 16,
			height: 16,
		})
		const off = await css(wifi, 'background-color')
		const on = await css(bluetooth, 'background-color')
		expect(off).not.toBe(on)
		await wifi.focus()
		await page.keyboard.press('Space')
		await expect
			.poll(() => thumbBox(wifi))
			.toEqual({ x: 16, y: 2, width: 16, height: 16 })
		await expect.poll(() => css(wifi, 'background-color')).toBe(on)
		done()
	})

	test('hover stretches the thumb into a pill, a press squashes it, both on the moderate spring', async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
		const bluetooth = page.getByRole('switch', { name: 'Bluetooth' })
		const thumb = thumbOf(wifi)
		expect(await css(thumb, 'transition-property')).toBe(
			'translate, width, height',
		)
		// The generated `moderate` spring tokens (motion.moderateSpringDuration /
		// moderateSpringEasing, scripts/generate-motion-tokens.mjs): 200ms.
		expect(await css(thumb, 'transition-duration')).toBe('0.2s')
		expect(await css(thumb, 'transition-timing-function')).toMatch(
			/^linear\(0 0%, 0\.1244 5\.26316%, /,
		)
		const idle = await css(wifi, 'background-color')
		// Hovering the label text, not the track: the row is the target.
		await page.getByText('Wi-Fi', { exact: true }).hover()
		await expect
			.poll(() => thumbBox(wifi))
			.toEqual({ x: 2, y: 2, width: 18, height: 16 })
		await expect.poll(() => css(wifi, 'background-color')).not.toBe(idle)
		await page.mouse.down()
		await expect
			.poll(() => thumbBox(wifi))
			.toEqual({ x: 2, y: 4, width: 20, height: 12 })
		await page.mouse.up()
		// Checked, the extra width grows inward: the outer edge stays 2px in.
		await bluetooth.hover()
		await expect
			.poll(() => thumbBox(bluetooth))
			.toEqual({ x: 14, y: 2, width: 18, height: 16 })
		done()
	})

	test('reduced motion keeps the size morph and drops the travel', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const done = await open(page, 'fixture')
		const thumb = thumbOf(page.getByRole('switch', { name: 'Wi-Fi' }))
		expect(await css(thumb, 'transition-property')).toBe('width, height')
		done()
	})

	test('a drag past the middle toggles once; a drag that stays snaps back', async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
		// Mid-drag, the thumb follows the pointer.
		expect(await drag(page, wifi, 6, 30)).toMatch(/^[\d.]+px -50%$/)
		await expect(wifi).toHaveAttribute('aria-checked', 'true')
		// The click the release produces is swallowed: still on a moment later.
		await page.waitForTimeout(100)
		await expect(wifi).toHaveAttribute('aria-checked', 'true')
		// Away from the row, so the thumb is not a hovered pill.
		await page.mouse.move(0, 0)
		await expect.poll(() => thumbBox(wifi)).toMatchObject({ x: 16 })
		await drag(page, wifi, 28, 31)
		await page.waitForTimeout(100)
		await expect(wifi).toHaveAttribute('aria-checked', 'true')
		await drag(page, wifi, 28, 4)
		await expect(wifi).toHaveAttribute('aria-checked', 'false')
		await page.mouse.move(0, 0)
		await expect.poll(() => thumbBox(wifi)).toMatchObject({ x: 2 })
		// The thumb carries no inline travel once the drag is over.
		expect(await thumbOf(wifi).getAttribute('style')).toBeFalsy()
		done()
	})

	test('a canceled pointer ends the drag: the thumb snaps back and the release toggles nothing', async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
		const row = page.locator('label', { has: wifi })
		// The pointer the drag runs on, read from its own pointerdown.
		await row.evaluate((frame) => {
			frame.addEventListener('pointerdown', (event) => {
				;(window as unknown as { dragPointer: number }).dragPointer = (
					event as PointerEvent
				).pointerId
			})
		})
		const box = (await wifi.boundingBox())!
		const y = box.y + box.height / 2
		await page.mouse.move(box.x + 6, y)
		await page.mouse.down()
		for (const x of [10, 14, 18, 22, 26, 30])
			await page.mouse.move(box.x + x, y)
		expect(
			await thumbOf(wifi).evaluate(
				(thumb) => (thumb as HTMLElement).style.translate,
			),
		).toMatch(/^[\d.]+px -50%$/)
		// The platform takes the pointer (a gesture, a lost capture).
		await row.evaluate((frame) =>
			frame.dispatchEvent(
				new PointerEvent('pointercancel', {
					bubbles: true,
					pointerId: (window as unknown as { dragPointer: number }).dragPointer,
				}),
			),
		)
		expect(await thumbOf(wifi).getAttribute('style')).toBeFalsy()
		expect(
			await row.evaluate((frame) =>
				frame.hasPointerCapture(
					(window as unknown as { dragPointer: number }).dragPointer,
				),
			),
		).toBe(false)
		await page.mouse.move(box.x + 34, y)
		await page.mouse.up()
		await page.waitForTimeout(100)
		// No drag was running at the release; the mouse's own click (down and up
		// on the row) is a press, and presses toggle.
		await expect(wifi).toHaveAttribute('aria-checked', 'true')
		await page.mouse.move(0, 0)
		await expect.poll(() => thumbBox(wifi)).toMatchObject({ x: 16 })
		// A pointer that is not the drag's leaves it running.
		await drag(page, wifi, 28, 4)
		await expect(wifi).toHaveAttribute('aria-checked', 'false')
		done()
	})

	test('keyboard focus rings the track', async ({ page }) => {
		const done = await open(page, 'fixture')
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
		expect(await css(wifi, 'box-shadow')).toBe('none')
		await page.getByRole('switch', { name: 'Bluetooth' }).focus()
		await page.keyboard.press('Shift+Tab')
		await expect(wifi).toBeFocused()
		await expect.poll(() => css(wifi, 'box-shadow')).toContain('3px')
		done()
	})

	test.describe('in forced colors', () => {
		test.use({ forcedColors: 'active' })

		/** Thumb and track backgrounds, and the track's outline, as rendered. */
		const look = async (control: Locator) => ({
			track: await css(control, 'background-color'),
			thumb: await css(thumbOf(control), 'background-color'),
			outline: [
				await css(control, 'outline-style'),
				await css(control, 'outline-width'),
				await css(control, 'outline-color'),
			].join(' '),
		})

		test('thumb and track stay apart on, off and disabled, and the edge shows', async ({
			page,
		}) => {
			const done = await open(page, 'bare')
			expect(
				await page.evaluate(
					() => matchMedia('(forced-colors: active)').matches,
				),
			).toBe(true)
			for (const name of ['Bluetooth', 'Location', 'Hotspot', 'Roaming']) {
				const control = page.getByRole('switch', { name })
				const { track, thumb, outline } = await look(control)
				expect(thumb, `${name}: thumb and track share a color`).not.toBe(track)
				expect(outline, `${name}: no track edge`).toMatch(/^solid 1px /)
			}
			// Off and on differ; disabled differs from enabled.
			const off = await look(page.getByRole('switch', { name: 'Bluetooth' }))
			const on = await look(page.getByRole('switch', { name: 'Location' }))
			const offDisabled = await look(
				page.getByRole('switch', { name: 'Hotspot' }),
			)
			const onDisabled = await look(
				page.getByRole('switch', { name: 'Roaming' }),
			)
			expect(on.track).not.toBe(off.track)
			expect(offDisabled.outline).not.toBe(off.outline)
			expect(onDisabled.track).not.toBe(on.track)
			done()
		})

		test('keyboard focus draws an outline ring, where the box-shadow ring is dropped', async ({
			page,
		}) => {
			const done = await open(page, 'fixture')
			const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
			const resting = await look(wifi)
			await page.getByRole('switch', { name: 'Bluetooth' }).focus()
			await page.keyboard.press('Shift+Tab')
			await expect(wifi).toBeFocused()
			await expect.poll(() => css(wifi, 'outline-width')).toBe('2px')
			expect(await css(wifi, 'outline-style')).toBe('solid')
			expect(await css(wifi, 'outline-offset')).toBe('2px')
			expect(await css(wifi, 'outline-color')).not.toBe(
				resting.outline.split(' ').slice(2).join(' '),
			)
			done()
		})
	})

	test('bare: no row, the track is the frame and takes the disabled look', async ({
		page,
	}) => {
		const done = await open(page, 'bare')
		const bluetooth = page.getByRole('switch', { name: 'Bluetooth' })
		const hotspot = page.getByRole('switch', { name: 'Hotspot' })
		await expect(page.locator('label', { has: bluetooth })).toHaveCount(0)
		expect(await css(hotspot, 'opacity')).toBe('0.5')
		await bluetooth.click()
		await expect(bluetooth).toHaveAttribute('aria-checked', 'true')
		await drag(page, bluetooth, 28, 4)
		await expect(bluetooth).toHaveAttribute('aria-checked', 'false')
		done()
	})

	test('read-only: neither a press nor a drag changes it', async ({ page }) => {
		const done = await open(page, 'read-only')
		const control = page.getByRole('switch', { name: 'Encrypt backups' })
		await control.click()
		// The thumb never follows the pointer.
		expect(await drag(page, control, 28, 4)).toBe('')
		await page.waitForTimeout(100)
		await expect(control).toHaveAttribute('aria-checked', 'true')
		expect(await css(control, 'cursor')).toBe('default')
		done()
	})

	test('right to left: the thumb travels toward the start, and a drag follows', async ({
		page,
	}) => {
		const done = await open(page, 'rtl')
		const [off, on] = [
			page.getByRole('switch', { name: 'مزامنة' }),
			page.getByRole('switch', { name: 'إشعارات' }),
		]
		expect(await thumbBox(off)).toMatchObject({ x: 16 })
		expect(await thumbBox(on)).toMatchObject({ x: 2 })
		await drag(page, off, 28, 4)
		await expect(off).toHaveAttribute('aria-checked', 'true')
		await expect.poll(() => thumbBox(off)).toMatchObject({ x: 2 })
		done()
	})

	test('a <label for> outside names the switch and a press on it toggles it', async ({
		page,
	}) => {
		const done = await open(page, 'outside-labels')
		const airplane = page.getByRole('switch', { name: 'Airplane mode' })
		await expect(airplane).toHaveAttribute('id', 'airplane-mode')
		await expect(airplane).toHaveAttribute('aria-checked', 'false')
		await page.getByText('Airplane mode', { exact: true }).click()
		await expect(airplane).toHaveAttribute('aria-checked', 'true')
		await expect(airplane).toBeFocused()
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(page.locator('[data-readout="submitted"]')).toHaveText(
			'airplane=on',
		)
		done()
	})

	test('a disabled <fieldset> disables its switches: look, focus, presses, drags and the form', async ({
		page,
	}) => {
		const done = await open(page, 'outside-labels')
		const location = page.getByRole('switch', { name: 'Share location' })
		const contacts = page.getByRole('switch', { name: 'Share contacts' })
		const own = page.getByRole('switch', { name: 'Disabled on its own' })
		const submitted = page.locator('[data-readout="submitted"]')
		const save = page.getByRole('button', { name: 'Save' })
		const row = (control: Locator) => page.locator('label', { has: control })
		for (const control of [location, contacts]) {
			await expect(control).toBeDisabled()
			await expect(control).toHaveAttribute('data-disabled', '')
		}
		// The look of a switch disabled by its own prop.
		expect(await css(row(location), 'opacity')).toBe(
			await css(row(own), 'opacity'),
		)
		expect(await css(row(location), 'opacity')).toBe('0.5')
		expect(await css(contacts, 'opacity')).toBe('0.5')
		// Out of the tab order and out of reach.
		await page.getByRole('switch', { name: 'Airplane mode' }).focus()
		await page.keyboard.press('Tab')
		await expect(location).not.toBeFocused()
		await expect(contacts).not.toBeFocused()
		await contacts.click({ force: true })
		expect(await drag(page, contacts, 6, 30)).toBe('')
		await expect(contacts).toHaveAttribute('aria-checked', 'false')
		await expect(location).toHaveAttribute('aria-checked', 'true')
		// Left out of the form, the checked one too.
		await save.click()
		await expect(submitted).toHaveText('nothing')
		// Enabled, they act and submit.
		await page.getByRole('button', { name: 'Enable sharing' }).click()
		await expect(location).toBeEnabled()
		await expect(location).not.toHaveAttribute('data-disabled')
		await expect.poll(() => css(row(location), 'opacity')).toBe('1')
		await contacts.click()
		await expect(contacts).toHaveAttribute('aria-checked', 'true')
		await save.click()
		await expect(submitted).toHaveText('location=on&contacts=on')
		// Disabled again, the state stays and the form drops them.
		await page.getByRole('button', { name: 'Disable sharing' }).click()
		await expect(contacts).toBeDisabled()
		await expect(contacts).toHaveAttribute('aria-checked', 'true')
		await save.click()
		await expect(submitted).toHaveText('nothing')
		done()
	})

	test('form: name and value submit while on, required blocks, reset restores the default', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submitted = page.locator('[data-readout="submitted"]')
		const reason = page.locator('[data-readout="reason"]')
		await page.getByText('Accept the policy').click()
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(submitted).toHaveText('digest=weekly&policy=on')
		await page.getByText('Product updates').click()
		await page.getByText('Weekly digest').click()
		await expect(reason).toHaveText('false press')
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(submitted).toHaveText('updates=on&policy=on')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(reason).toHaveText('true reset')
		await expect(
			page.getByRole('switch', { name: 'Weekly digest' }),
		).toHaveAttribute('aria-checked', 'true')
		await expect(
			page.getByRole('switch', { name: 'Product updates' }),
		).toHaveAttribute('aria-checked', 'false')
		done()
	})

	test('controller: a button outside toggles it, and the reason says so', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const control = page.getByRole('switch', { name: 'Wi-Fi' })
		const checked = page.locator('[data-readout="checked"]')
		const reason = page.locator('[data-readout="reason"]')
		await page.getByRole('button', { name: 'Toggle from outside' }).click()
		await expect(checked).toHaveText('false')
		await expect(reason).toHaveText('imperative')
		await expect(control).toHaveAttribute('aria-checked', 'false')
		await control.click()
		await expect(reason).toHaveText('press')
		await expect(control).toHaveAttribute('aria-checked', 'true')
		done()
	})

	test('a canceled change holds, a drag release included, until the controller commits it', async ({
		page,
	}) => {
		const done = await open(page, 'saving')
		const control = page.getByRole('switch', { name: 'Automatic backups' })
		const saving = page.locator('[data-readout="saving"]')
		await drag(page, control, 6, 30)
		await expect(saving).toHaveText('true')
		await expect(control).toHaveAttribute('aria-busy', 'true')
		await expect(control).toHaveAttribute('aria-checked', 'false')
		// The thumb goes back to the side the switch is on while it saves.
		await expect.poll(() => thumbBox(control)).toMatchObject({ x: 2 })
		await expect(saving).toHaveText('false')
		await expect(control).toHaveAttribute('aria-checked', 'true')
		done()
	})

	test('native attributes and handlers reach the switch, the app first; render changes its element', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const sync = page.getByRole('switch', { name: 'Sync' })
		await expect(sync).toHaveAttribute('id', 'native-switch')
		await expect(sync).toHaveAttribute('data-testid', 'native-switch')
		expect(await css(sync, 'margin-inline-start')).toBe('4px')
		// Glaze's class stays beside whatever the app passes.
		await expect(sync).toHaveAttribute('class', /switch__switchStyles\.track|x/)
		await sync.focus()
		await page.keyboard.press('Space')
		await expect(page.locator('[data-readout="keys"]')).toHaveText(' ')
		await expect(sync).toHaveAttribute('aria-checked', 'true')
		// The app's preventDefault() stops the press and the drag.
		const blocked = page.getByRole('switch', { name: 'Blocked by the app' })
		await blocked.click()
		expect(await drag(page, blocked, 6, 30)).toBe('')
		await page.waitForTimeout(100)
		await expect(blocked).toHaveAttribute('aria-checked', 'false')
		// Bare, Glaze's drag shares the switch element: still after the app's.
		const bare = page.getByRole('switch', { name: 'Blocked bare' })
		expect(await drag(page, bare, 6, 30)).toBe('')
		await page.waitForTimeout(100)
		await expect(bare).toHaveAttribute('aria-checked', 'false')
		// `render` swaps the element, the part's props stay on it.
		const rendered = page.getByRole('switch', { name: 'Rendered' })
		await expect(rendered).toHaveAttribute('data-testid', 'rendered-switch')
		await rendered.click()
		await expect(rendered).toHaveAttribute('aria-checked', 'true')
		done()
	})

	test('a dynamic styles value reaches the track and follows changes, beside the app style', async ({
		page,
	}) => {
		const done = await open(page, 'dynamic-styles')
		const object = page.getByRole('switch', { name: 'Object style' })
		const fn = page.getByRole('switch', { name: 'Function style' })
		// StyleX writes the dynamic value as an inline custom property next to
		// its class; a class alone leaves the track at its token width (34px).
		await expect.poll(() => css(object, 'width')).toBe('40px')
		await expect.poll(() => css(fn, 'width')).toBe('40px')
		expect(await css(object, 'margin-inline-start')).toBe('6px')
		expect(await css(fn, 'margin-inline-start')).toBe('8px')
		await page.getByRole('button', { name: 'Widen' }).click()
		await expect.poll(() => css(object, 'width')).toBe('48px')
		await expect.poll(() => css(fn, 'width')).toBe('48px')
		expect(await css(object, 'margin-inline-start')).toBe('6px')
		// The function form follows the switch's state, and the dynamic value stays.
		await fn.click()
		await expect(fn).toHaveAttribute('aria-checked', 'true')
		await expect.poll(() => css(fn, 'margin-inline-start')).toBe('10px')
		expect(await css(fn, 'width')).toBe('48px')
		done()
	})

	test('composed from the layers: the same role, name, checked state, row press and drag as the pre-bound switch', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const control = page.getByRole('switch', { name })
			await expect(control).toHaveAttribute('aria-checked', 'false')
			await expect(thumbOf(control)).toHaveCount(1)
			// The whole labeled row toggles.
			await page.getByText(name, { exact: true }).click()
			await expect(control).toHaveAttribute('aria-checked', 'true')
			await control.press('Space')
			await expect(control).toHaveAttribute('aria-checked', 'false')
			// The thumb follows the pointer, a release past the middle toggles once.
			expect(await drag(page, control, 6, 30)).toMatch(/^[\d.]+px -50%$/)
			await expect(control).toHaveAttribute('aria-checked', 'true')
			await page.waitForTimeout(100)
			await expect(control).toHaveAttribute('aria-checked', 'true')
			await drag(page, control, 28, 4)
			await expect(control).toHaveAttribute('aria-checked', 'false')
			expect(await thumbOf(control).getAttribute('style')).toBeFalsy()
		}
		done()
	})

	test('unmounting leaves no switch alive', async ({ page }) => {
		const done = await open(page, 'fixture')
		await skipOnDevServer(page)
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
		await wifi.click()
		await drag(page, wifi, 28, 4)
		await page.getByText('Bluetooth', { exact: true }).hover()
		for (let round = 0; round < 10; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="switch"]'),
			)
			await switchStory(page, story('fixture'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="switch"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="switch"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="switch"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees a switch something still holds', async ({
		page,
	}) => {
		await openStory(page, story('fixture'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="switch"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="switch"]'),
		)
		// One held node keeps its whole detached tree: all four switches.
		expect(await detachedElements(page, '[data-slot="switch"]')).toBe(4)
	})

	// Touch: a finger drags the thumb the way a mouse does. Chrome turns touches
	// into pointer events (pointerType "touch"); the page must not take the
	// gesture as a pan, which would cancel the pointer mid-drag.
	test.describe('touch', () => {
		test.use({ hasTouch: true })

		/** Drags a finger from `fromX` to `toX` (px from the track's left). */
		async function touchDrag(
			page: Page,
			control: Locator,
			fromX: number,
			toX: number,
		) {
			const box = (await control.boundingBox())!
			const y = box.y + box.height / 2
			const cdp = await page.context().newCDPSession(page)
			const touch = (
				type: 'touchStart' | 'touchMove' | 'touchEnd',
				x?: number,
			) =>
				cdp.send('Input.dispatchTouchEvent', {
					type,
					touchPoints: x === undefined ? [] : [{ x: box.x + x, y }],
				})
			await touch('touchStart', fromX)
			const steps = Math.max(1, Math.ceil(Math.abs(toX - fromX) / 4))
			for (let i = 1; i <= steps; i++)
				await touch('touchMove', fromX + ((toX - fromX) * i) / steps)
			const travel = await thumbOf(control).evaluate(
				(thumb) => (thumb as HTMLElement).style.translate,
			)
			await touch('touchEnd')
			await cdp.detach()
			return travel
		}

		for (const [name, label] of [
			['fixture', 'Wi-Fi'],
			['bare', 'Bluetooth'],
		] as const)
			test(`a finger drag past the middle toggles once, ${name === 'bare' ? 'bare' : 'in a labeled row'}`, async ({
				page,
			}) => {
				const done = await open(page, name)
				const control = page.getByRole('switch', { name: label })
				const types: string[] = []
				await page.exposeFunction('logPointer', (type: string) =>
					types.push(type),
				)
				await page.evaluate(() => {
					for (const type of ['pointerdown', 'pointercancel'])
						window.addEventListener(
							type,
							(event) =>
								(
									window as unknown as {
										logPointer: (type: string) => void
									}
								).logPointer(
									`${event.type}:${(event as PointerEvent).pointerType}`,
								),
							true,
						)
				})
				expect(await touchDrag(page, control, 6, 30)).toMatch(/^[\d.]+px -50%$/)
				await expect(control).toHaveAttribute('aria-checked', 'true')
				await page.waitForTimeout(100)
				await expect(control).toHaveAttribute('aria-checked', 'true')
				expect(types).toContain('pointerdown:touch')
				expect(types).not.toContain('pointercancel:touch')
				expect(await thumbOf(control).getAttribute('style')).toBeFalsy()
				expect(await touchDrag(page, control, 30, 4)).toMatch(/^[\d.]+px -50%$/)
				await expect(control).toHaveAttribute('aria-checked', 'false')
				done()
			})
	})
})
