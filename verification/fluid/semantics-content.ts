// Semantic acceptance for the Fluid content components (Solid bindings):
// badge, input copy, card
// and banner. Pixels are not checked (docs/fluid-sync.md); these cases
// cover roles, names, keyboard, focus and cleanup.
import {
	expect,
	type Locator,
	type Page,
	type TestType,
} from '@playwright/test'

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
async function tabTo(page: Page, target: Locator) {
	for (let i = 0; i < 30; i++) {
		await page.keyboard.press('Tab')
		if (await target.evaluate((e) => e === document.activeElement)) return
	}
	throw new Error('Tab did not reach the target')
}
const opacityOf = (locator: Locator) =>
	locator.evaluate((e) => Number(getComputedStyle(e).opacity))

export function defineContentSemantics(test: TestType<any, any>, url: Url) {
	test('Fluid Badge: label, variants and the dot', async ({ page }) => {
		const errors = await open(page, url('case=fluid-badge'))
		await expect(page.locator('[data-key]')).toHaveCount(34)
		await expect(page.locator('[data-key="solid-green"]')).toHaveText('Green')
		await expect(page.locator('[data-key="dot-amber"]')).toHaveText('Amber')
		// The dot variant carries a colored dot before the label, the solid one none.
		await expect(page.locator('[data-key="dot-amber"] > span')).toHaveCount(2)
		await expect(page.locator('[data-key="solid-green"] > span')).toHaveCount(1)
		// Size and shape pins apply as themes on the badge itself.
		const solid = page.locator('[data-key="solid-red"]')
		const height = await solid.evaluate(
			(e: Element) => e.getBoundingClientRect().height,
		)
		expect(height).toBe(24)
		expect(errors).toEqual([])
		await page.goto(url('case=fluid-badge&size=compact'))
		await expect(page.locator(region)).toBeVisible()
		expect(
			await page
				.locator('[data-key="solid-red"]')
				.evaluate((e: Element) => e.getBoundingClientRect().height),
		).toBe(20)
	})

	test('Fluid Card: roles, selection and the stretched overlay', async ({
		page,
	}) => {
		const errors = await open(page, url('case=fluid-card&mode=list'))
		const cards = page.locator('[data-slot="card"]')
		await expect(cards).toHaveCount(3)
		// A clickable card is a pressed-state button named by its label.
		const notifications = page.getByRole('button', { name: 'Notifications' })
		const profile = page.getByRole('button', { name: 'Profile' })
		await expect(profile).toHaveAttribute('aria-pressed', 'true')
		await expect(notifications).not.toHaveAttribute('aria-pressed', 'true')
		await cards.nth(0).click()
		await expect(notifications).toHaveAttribute('aria-pressed', 'true')
		await expect(profile).not.toHaveAttribute('aria-pressed', 'true')
		// The title carries the persistent selection (weight), not the hover.
		await expect(cards.nth(0)).toHaveAttribute('data-selected', '')
		// Keyboard: the overlay buttons are tab stops and Enter selects.
		await tabTo(page, profile)
		await page.keyboard.press('Enter')
		await expect(profile).toHaveAttribute('aria-pressed', 'true')
		expect(errors).toEqual([])
	})

	test('Fluid Card: only clickable cards are hover targets; dismiss is revealed', async ({
		page,
	}) => {
		await open(page, url('case=fluid-card&mode=media'))
		const cards = page.locator('[data-slot="card"]')
		const group = page.locator('[data-slot="card-group"]')
		const dismiss = (index: number) =>
			cards.nth(index).getByRole('button', { name: 'Dismiss' })
		// The informational card has no overlay and is not a hover target.
		await expect(
			cards.nth(0).locator(':scope > [aria-label]:not([aria-label=Dismiss])'),
		).toHaveCount(0)
		await expect(
			cards.nth(1).getByRole('button', { name: 'Profile' }),
		).toHaveCount(1)
		// The dismiss control hides until hover or focus, and does not catch taps.
		expect(await opacityOf(dismiss(0))).toBe(0)
		await expect(dismiss(0)).toHaveCSS('pointer-events', 'none')
		const first = (await cards.nth(0).boundingBox())!
		await page.mouse.move(first.x + 40, first.y + 40, { steps: 4 })
		await expect.poll(() => opacityOf(dismiss(0))).toBe(1)
		// Over the informational card nothing lights: FF would light the nearest
		// clickable card (card 1), a highlight promising a click that lands on
		// card 0. Card 0 is never a target.
		await expect(cards.nth(0)).not.toHaveAttribute('data-interactive')
		await expect(cards.nth(1)).toHaveAttribute('data-interactive', '')
		await expect(group).not.toHaveAttribute('data-fluid-hover-active-index')
		const second = (await cards.nth(1).boundingBox())!
		await page.mouse.move(second.x + 40, second.y + 40, { steps: 4 })
		await expect(group).toHaveAttribute('data-fluid-hover-active-index', '1')
		await page.mouse.move(first.x + 40, first.y + 40, { steps: 4 })
		await expect(group).not.toHaveAttribute('data-fluid-hover-active-index')
		// Keyboard focus reveals it too.
		await page.mouse.move(0, 0, { steps: 4 })
		await expect.poll(() => opacityOf(dismiss(0))).toBe(0)
		await tabTo(page, dismiss(0))
		await expect.poll(() => opacityOf(dismiss(0))).toBe(1)
	})

	test('Fluid Card: links, dismiss and size pins', async ({ page }) => {
		const errors = await open(page, url('case=fluid-card&mode=standalone'))
		// A card with href renders its overlay as a link.
		const link = page.getByRole('link', { name: 'Notifications' })
		await expect(link).toHaveAttribute('href', '#standalone')
		// An external CardButton opens a new tab safely.
		const docs = page.getByRole('link', { name: 'Docs' })
		await expect(docs).toHaveAttribute('target', '_blank')
		await expect(docs).toHaveAttribute('rel', 'noopener noreferrer')
		// An always-visible dismiss removes the card when pressed.
		const rich = page.locator('[data-key="rich"]')
		await expect(rich).toBeVisible()
		await rich.getByRole('button', { name: 'Dismiss' }).click()
		await expect(rich).toHaveCount(0)
		expect(errors).toEqual([])
	})

	test('Fluid Banner: live-region roles and self-dismissal', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const errors = await open(page, url('case=fluid-banner'))
		// Errors and warnings interrupt a screen reader; the rest wait their turn.
		await expect(page.getByRole('alert')).toHaveCount(4)
		await expect(page.getByRole('status')).toHaveCount(6)
		const banner = page.locator('[data-key="success-high"]')
		await expect(banner).toHaveAttribute('data-status', 'success')
		await expect(banner).toHaveAttribute('data-contrast', 'high')
		await banner.getByRole('button', { name: 'Dismiss' }).click()
		// A closed banner keeps its DOM: hidden, out of the accessibility tree.
		await expect(banner).toBeHidden()
		await expect(page.getByRole('status')).toHaveCount(5)
		expect(errors).toEqual([])
	})

	test('Fluid Banner: actions trail the title, drop under a description or a narrow banner', async ({
		page,
	}) => {
		await open(page, url('case=fluid-banner&mode=detail'))
		const y = async (locator: Locator) => (await locator.boundingBox())!.y
		const trailing = page.locator('[data-key="trailing"]')
		// Title-only and wide: the actions share the title's row.
		expect(
			Math.abs(
				(await y(trailing.getByRole('button', { name: 'Upgrade' }))) -
					(await y(trailing.locator('[data-slot="banner-title"]'))),
			),
		).toBeLessThan(12)
		// With a description they sit under the text.
		const described = page.locator('[data-key="described"]')
		expect(
			await y(described.getByRole('button', { name: 'Review' })),
		).toBeGreaterThan(
			await y(described.locator('[data-slot="banner-description"]')),
		)
		// A narrow banner (under 24rem) drops them below the title too.
		const narrow = page.locator('[data-key="narrow"]')
		expect(
			await y(narrow.getByRole('button', { name: 'Update' })),
		).toBeGreaterThan(
			(await y(narrow.locator('[data-slot="banner-title"]'))) + 10,
		)
		// Under the text the strongest action leads: primary, secondary, ghost.
		const order = await described
			.locator('[data-slot="banner-actions"] > *')
			.evaluateAll((items: Element[]) =>
				items.map((e) => e.textContent?.trim()),
			)
		expect(order).toEqual(['Review', 'Remind me', 'Learn more'])
		const link = described.getByRole('link', { name: 'Learn more' })
		await expect(link).toHaveAttribute('target', '_blank')
		await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
	})

	test('Fluid Banner: controlled open collapses the row and hands focus on', async ({
		page,
	}) => {
		const errors = await open(page, url('case=fluid-banner&mode=motion'))
		const banner = page.locator('[data-key="banner"]')
		const content = page.locator('[data-key="content"]')
		await expect(banner).toBeVisible()
		const before = (await content.boundingBox())!.y
		// Dismissing from the keyboard hands focus to the nearest control, so it
		// does not fall back to the top of the page.
		const dismiss = banner.getByRole('button', { name: 'Dismiss' })
		await dismiss.focus()
		await page.keyboard.press('Enter')
		await expect(page.locator('[data-key="toggle"]')).toBeFocused()
		await expect(banner).toBeHidden()
		await expect
			.poll(async () => (await content.boundingBox())!.y)
			.toBeLessThan(before - 40)
		// The toggle brings it back: the space opens again and the banner returns.
		await page.locator('[data-key="toggle"]').click()
		await expect(banner).toBeVisible()
		await expect.poll(async () => (await content.boundingBox())!.y).toBe(before)
		expect(errors).toEqual([])
	})

	test('Fluid Banner: under reduced motion, closing collapses the row in CSS with the DOM kept', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const errors = await open(page, url('case=fluid-banner&mode=motion'))
		const banner = page.locator('[data-key="banner"]')
		const host = page.locator('[inert]')
		const content = page.locator('[data-key="content"]')
		const toggle = page.locator('[data-key="toggle"]')
		const column = (await content.locator('..').boundingBox())!.y
		const before = (await content.boundingBox())!.y
		await toggle.click()
		// The banner's DOM stays; the closed state alone collapses the row and
		// gives back the column's gap, so the content sits where the banner was.
		await expect(host).toHaveCount(1)
		await expect(banner).toHaveCount(1)
		await expect(banner).toBeHidden()
		await expect
			.poll(async () => (await host.boundingBox())?.height ?? 0)
			.toBe(0)
		expect(before).toBeGreaterThan(column + 40)
		await expect.poll(async () => (await content.boundingBox())!.y).toBe(column)
		await toggle.click()
		await expect(banner).toBeVisible()
		await expect.poll(async () => (await content.boundingBox())!.y).toBe(before)
		expect(errors).toEqual([])
	})
}
