// Semantic acceptance for the Fluid primitives, run by the Solid Explorer
// (tests/fluid.spec.ts).
// Pixels are not checked (docs/fluid-sync.md); these cases cover what
// pixels cannot: roles, names, keyboard, focus, form state and cleanup.
import { expect, type Page, type TestType } from '@playwright/test'

type Url = (search: string) => string

const region = '[data-fluid-case][data-ready]'

async function open(page: Page, url: string) {
	const errors: string[] = []
	page.on('pageerror', (error) => errors.push(error.message))
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text())
	})
	await page.goto(url)
	await expect(page.locator(region)).toBeVisible()
	return errors
}

// Playwright's TestType generics differ per config; only `test(name, fn)` is used.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function defineFluidSemantics(test: TestType<any, any>, url: Url) {
	test('Fluid Button keeps native semantics, focus ring and loading state', async ({
		page,
	}) => {
		await open(page, url('case=fluid-button'))
		const primary = page.getByRole('button', { name: 'Continue' }).first()
		const clicks = await primary.evaluate((button: HTMLElement) => {
			;(window as unknown as { __clicks: number }).__clicks = 0
			button.addEventListener('click', () => {
				;(window as unknown as { __clicks: number }).__clicks++
			})
			return 0
		})
		expect(clicks).toBe(0)
		await primary.focus()
		await page.keyboard.press('Enter')
		await page.keyboard.press('Space')
		expect(
			await page.evaluate(
				() => (window as unknown as { __clicks: number }).__clicks,
			),
		).toBe(2)
		// Keyboard focus earns the 1px focus ring; a pointer press does not.
		await page.keyboard.press('Shift+Tab')
		await page.keyboard.press('Tab')
		await expect(primary).toBeFocused()
		expect(
			await primary.evaluate((b: HTMLElement) => getComputedStyle(b).boxShadow),
		).toContain('1px')
		// Icon-only buttons are named by aria-label and keep the button role.
		await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(4)
		await expect(
			page.getByRole('button', { name: 'Disabled' }).first(),
		).toBeDisabled()
		await page.goto(url('case=fluid-button&mode=loading'))
		const saving = page.getByRole('button', { name: 'Saving' })
		await expect(saving).toBeDisabled()
		await expect(saving).toHaveAttribute('aria-busy', 'true')
	})

	test('Fluid Switch toggles from the row, keyboard and a drag, once each', async ({
		page,
	}) => {
		const errors = await open(page, url('case=fluid-switch'))
		const wifi = page.getByRole('switch', { name: 'Wi-Fi' })
		await expect(wifi).not.toBeChecked()
		// The whole labeled row is the target.
		await page.getByText('Wi-Fi', { exact: true }).click()
		await expect(wifi).toBeChecked()
		await wifi.focus()
		await page.keyboard.press('Space')
		await expect(wifi).not.toBeChecked()
		// A drag past the midpoint toggles exactly once (the release click is swallowed).
		// The switch is the track (UI SDK's <button role="switch">).
		const track = wifi
		const box = (await track.boundingBox())!
		const y = box.y + box.height / 2
		await page.mouse.move(box.x + 6, y)
		await page.mouse.down()
		for (let i = 1; i <= 6; i++) await page.mouse.move(box.x + 6 + i * 4, y)
		await page.mouse.up()
		await expect(wifi).toBeChecked()
		await page.waitForTimeout(100)
		await expect(wifi).toBeChecked()
		// A drag that stays on its side snaps back without toggling.
		await page.mouse.move(box.x + box.width - 6, y)
		await page.mouse.down()
		await page.mouse.move(box.x + box.width - 3, y)
		await page.mouse.up()
		await page.waitForTimeout(100)
		await expect(wifi).toBeChecked()
		// Disabled rows do not toggle.
		const airplane = page.getByRole('switch', { name: 'Airplane mode' })
		await expect(airplane).toBeDisabled()
		await page
			.getByText('Airplane mode', { exact: true })
			.click({ force: true })
		await expect(airplane).not.toBeChecked()
		// Keyboard focus shows the ring on the track.
		await page.mouse.move(0, 0)
		await wifi.blur()
		await page.keyboard.press('Shift+Tab')
		await page.keyboard.press('Tab')
		await expect(wifi).toBeFocused()
		await expect
			.poll(() =>
				track.evaluate((t: HTMLElement) => getComputedStyle(t).boxShadow),
			)
			.toContain('3px')
		expect(errors).toEqual([])
	})
}

// The Fluid Accordion's scenarios moved to tests/storybook/accordion.spec.ts and
// tests/conformance/accordion.contract.ts with its rebuild on UI SDK.

// The Fluid Select's scenarios moved to tests/storybook/select.spec.ts and
// tests/conformance/select.contract.ts with its rebuild on UI SDK.

// The Fluid Scroll area's scenarios moved to tests/storybook/scroll-area.spec.ts
// with its rebuild on UI SDK.
