import { expect, test } from '@playwright/test'

import { collectErrors, openStory, settle, storyUrl } from './story'

// MorphingModal (patterns/effects/morphing-modal) through
// stories/previews/modal-preview.tsx; restored from 0b602f58^
// tests/interactions.spec.ts. The panel is UI SDK's modal DialogContent.

const ghosts = '[aria-hidden="true"][inert]'

for (const placement of ['bottom', 'center'])
	test(`modal ${placement}: morph, focus containment, exit and restoration`, async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(
			page,
			`patterns-effects-morphing-modal--${placement === 'center' ? 'center' : 'default'}`,
		)
		const trigger = page.getByRole('button', { name: 'Open wallet options' })
		await trigger.click()
		const panel = page.getByRole('dialog', { name: 'Wallet options' })
		await expect(panel).toBeVisible()
		await expect(
			page.getByRole('button', { name: 'Close', exact: true }),
		).toBeFocused()
		await settle(panel)
		const optionsHeight = (await panel.boundingBox())!.height
		await page.getByRole('button', { name: 'View Private Key' }).click()
		await expect(
			page.getByRole('heading', { name: 'Private Key', exact: true }),
		).toBeVisible()
		await expect
			.poll(async () => (await panel.boundingBox())!.height)
			.toBeGreaterThan(optionsHeight + 60)
		await page.getByRole('button', { name: 'Back', exact: true }).click()
		await page.getByRole('button', { name: 'View Recovery Phrase' }).click()
		await expect(
			page.getByRole('heading', { name: 'Recovery Phrase', exact: true }),
		).toBeVisible()
		await expect(panel.locator(ghosts)).toHaveCount(0)
		for (let i = 0; i < 8; i++) {
			await page.keyboard.press('Tab')
			expect(
				await panel.evaluate((el) => el.contains(document.activeElement)),
			).toBe(true)
		}
		await page.keyboard.press('Escape')
		await expect(panel).toHaveCount(0)
		await expect(trigger).toBeFocused()
		await trigger.click()
		await expect(
			page.getByRole('button', { name: 'Close', exact: true }),
		).toBeFocused()
		await page.evaluate(
			() =>
				new Promise((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(resolve)),
				),
		)
		await page.mouse.click(8, 8)
		await expect(panel).toHaveCount(0)
		expect(errors).toEqual([])
	})

test('closing mid-entrance and reopening leaves one live modal with no stale exits', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-effects-morphing-modal--default')
	const trigger = page.getByRole('button', { name: 'Open wallet options' })
	for (let i = 0; i < 4; i++) {
		await trigger.click()
		await expect(
			page.getByRole('button', { name: 'Close', exact: true }),
		).toBeFocused()
		await page.keyboard.press('Escape')
		await expect(page.getByRole('dialog')).toHaveCount(0)
	}
	await trigger.click()
	for (let i = 0; i < 3; i++) {
		await page.getByRole('button', { name: 'View Private Key' }).click()
		await page.getByRole('button', { name: 'Back', exact: true }).click()
	}
	const panel = page.getByRole('dialog', { name: 'Wallet options' })
	await expect(panel.locator(ghosts)).toHaveCount(0)
	await expect(page.getByRole('dialog')).toHaveCount(1)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('dialog')).toHaveCount(0)
	expect(errors).toEqual([])
})

test('reduced motion modal fades without translation', async ({ page }) => {
	const errors = collectErrors(page)
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await openStory(page, 'patterns-effects-morphing-modal--default')
	await page.getByRole('button', { name: 'Open wallet options' }).click()
	const panel = page.getByRole('dialog', { name: 'Wallet options' })
	await page.waitForTimeout(40)
	expect(
		await panel.evaluate(
			(el) => new DOMMatrix(getComputedStyle(el).transform).m42,
		),
	).toBe(0)
	await page.getByRole('button', { name: 'Close', exact: true }).click()
	await expect(panel).toHaveCSS('pointer-events', 'none')
	expect(
		await panel.evaluate(
			(el) => new DOMMatrix(getComputedStyle(el).transform).m42,
		),
	).toBe(0)
	await expect(panel).toHaveCount(0)
	expect(errors).toEqual([])
})

test('touch viewport keeps the modal in bounds', async ({
	browser,
	baseURL,
}) => {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
	})
	const page = await context.newPage()
	await page.goto(
		`${baseURL}${storyUrl('patterns-effects-morphing-modal--default')}`,
	)
	await page.getByRole('button', { name: 'Open wallet options' }).tap()
	const panel = page.getByRole('dialog', { name: 'Wallet options' })
	await page.getByRole('button', { name: 'View Recovery Phrase' }).tap()
	await settle(panel)
	const rect = (await panel.boundingBox())!
	expect(rect.x).toBeGreaterThanOrEqual(16)
	expect(rect.x + rect.width).toBeLessThanOrEqual(374)
	expect(rect.y + rect.height).toBeLessThanOrEqual(828)
	await page.getByRole('button', { name: 'Done', exact: true }).tap()
	await page.getByRole('button', { name: 'Close', exact: true }).tap()
	await expect(panel).toHaveCount(0)
	await context.close()
})

test('a view change during entrance measures layout height without inheriting the scale', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-morphing-modal--default')
	await expect(
		page.getByRole('button', { name: 'Open wallet options' }),
	).toBeVisible()
	await page.evaluate(async () => {
		const trigger = [...document.querySelectorAll('button')].find(
			(node) => node.textContent === 'Open wallet options',
		)!
		trigger.click()
		await new Promise((resolve) =>
			requestAnimationFrame(() => requestAnimationFrame(resolve)),
		)
		const privateKey = [...document.querySelectorAll('button')].find(
			(node) => node.textContent?.trim() === 'View Private Key',
		)!
		privateKey.click()
	})
	const panel = page.getByRole('dialog', { name: 'Wallet options' })
	await expect(
		page.getByRole('heading', { name: 'Private Key', exact: true }),
	).toBeVisible()
	await expect
		.poll(async () =>
			panel.evaluate((el) => {
				// The panel's in-flow child that holds the current view.
				const inner = [...el.children].find(
					(child) =>
						child.textContent?.includes('Your Private Key') &&
						!child.hasAttribute('aria-hidden'),
				) as HTMLElement
				return Math.abs(el.getBoundingClientRect().height - inner.offsetHeight)
			}),
		)
		.toBeLessThan(3)
	await page.keyboard.press('Escape')
	await expect(panel).toHaveCount(0)
})

test('a view opened from the keyboard keeps focus in the dialog', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-morphing-modal--default')
	await page.getByRole('button', { name: 'Open wallet options' }).click()
	const panel = page.getByRole('dialog', { name: 'Wallet options' })
	await page.getByRole('button', { name: 'View Private Key' }).focus()
	await page.keyboard.press('Enter')
	await expect(
		page.getByRole('heading', { name: 'Private Key', exact: true }),
	).toBeVisible()
	await expect
		.poll(() => panel.evaluate((el) => el.contains(document.activeElement)))
		.toBe(true)
	await page.keyboard.press('Escape')
	await expect(panel).toHaveCount(0)
})
