// Semantic acceptance for the wave-1 overlay primitives FF has no component
// for: the context menu, spinner and the anchored tooltip
// (the popover's moved to tests/storybook/popover.spec.ts with its UI SDK
// rebuild). Solid binding, Glaze-only fixture cases
// (explorer/fluid-fixture-overlays.tsx). Roles, names, keyboard, focus and
// unmount cleanup; the look is reviewed in Storybook.
import { expect, type TestType } from '@playwright/test'

import { open, runningAnimations } from './semantics-b2'

type Url = (search: string) => string

export function defineOverlaySemantics(test: TestType<any, any>, url: Url) {
	test('Popover releases its panel and animations on unmount', async ({
		page,
	}) => {
		const errors = await open(page, url('case=fluid-popover&mode=open&unmount'))
		await expect(page.getByRole('dialog')).toBeVisible()
		await page.locator('[data-fluid-unmount]').click({ force: true })
		await expect(page.locator('[data-fluid-case]')).toHaveCount(0)
		await expect(page.locator('[data-fluid-popover-content]')).toHaveCount(0)
		await page.waitForTimeout(400)
		expect(await runningAnimations(page)).toBe(0)
		expect(errors).toEqual([])
	})

	test('Spinner: a named status, a decorative mode, and the Button busy state', async ({
		page,
	}) => {
		const errors = await open(page, url('case=fluid-spinner'))
		await expect(page.getByRole('status', { name: 'Loading' })).toHaveCount(2)
		await expect(page.getByRole('status', { name: 'Saving' })).toHaveCount(1)
		// The decorative standalone spinner is hidden; a busy Button holds no
		// Spinner element, it draws the glyph itself (`::after`).
		await expect(
			page.locator('[data-spinner][aria-hidden="true"]'),
		).toHaveCount(1)
		const save = page.getByRole('button', { name: 'Save' }).first()
		await expect(save).toHaveAttribute('aria-busy', 'true')
		await expect(save).toBeDisabled()
		expect(
			await save.evaluate(
				(el: Element) => getComputedStyle(el, '::after').content,
			),
		).not.toBe('none')
		// The glyph is icon-sized (16px) in the control-height box (FF's two-arc
		// lap, 2026-11-27 sync); an explicit size fills the box.
		const glyph = page
			.getByRole('status', { name: 'Loading' })
			.first()
			.locator('svg')
		await expect
			.poll(async () => Math.round((await glyph.boundingBox())!.width))
			.toBe(16)
		expect(errors).toEqual([])
	})
}
