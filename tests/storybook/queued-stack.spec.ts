import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, openStory, settle } from './story'

// QueuedStack (patterns/agents/queued-stack.tsx) above a streaming
// InputMessage (stories/previews/queued-stack-preview.tsx): the collapsed pile,
// fan-out on hover and focus, the marker and count, edit, remove and Send now.

async function open(page: Page, name = 'default') {
	const errors = collectErrors(page)
	await openStory(page, `patterns-agents-queued-stack--${name}`)
	await expect(cards(page)).toHaveCount(3)
	return () => expect(errors).toEqual([])
}

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)
const stack = (page: Page) =>
	page.getByRole('group', { name: 'Queued messages', exact: true })
// A card is a named group; the exiting one is aria-hidden and not counted.
const cards = (page: Page) =>
	page.getByRole('group', { name: /^Queued message \d+ of \d+/ })
const marker = (page: Page) => page.getByLabel(/^\d+ queued messages?$/)
const field = (page: Page) => page.getByRole('textbox', { name: 'Message' })
const box = async (locator: Locator) => (await locator.boundingBox())!

/** Fans the pile out (a hover on the head) and waits for it to land. */
async function fan(page: Page) {
	await cards(page).nth(0).hover()
	await expect
		.poll(async () => (await box(stack(page))).height)
		.toBeGreaterThan(130)
	await settle(stack(page))
}

test.describe('QueuedStack', () => {
	test('collapsed, the cards peek 12px behind the head and scale down; the head has the marker and no count', async ({
		page,
	}) => {
		const done = await open(page)
		await settle(stack(page))
		const frame = await box(stack(page))
		expect(frame.height).toBeCloseTo(44 + 2 * 12, 0)
		const [head, second, third] = [
			await box(cards(page).nth(0)),
			await box(cards(page).nth(1)),
			await box(cards(page).nth(2)),
		]
		// Each deeper card rises by the peek and is a step narrower.
		expect(head.y - second.y).toBeGreaterThan(8)
		expect(second.y - third.y).toBeGreaterThan(8)
		expect(second.width).toBeLessThan(head.width)
		expect(third.width).toBeLessThan(second.width)
		await expect(marker(page).locator('svg')).toBeVisible()
		await expect(marker(page).locator('span')).toHaveCount(0)
		done()
	})

	test('past the peeks the count shows beside the marker and later cards hide', async ({
		page,
	}) => {
		const done = await open(page)
		await field(page).fill('Fourth')
		await field(page).press('Enter')
		await expect(cards(page)).toHaveCount(4)
		await expect(marker(page).locator('span')).toHaveText('4')
		await expect
			.poll(() =>
				cards(page)
					.nth(3)
					.evaluate((node) => Number(getComputedStyle(node).opacity)),
			)
			.toBe(0)
		done()
	})

	test('hover fans the cards into a list of 44px cards 8px apart, leaving collapses', async ({
		page,
	}) => {
		const done = await open(page)
		await settle(stack(page))
		const collapsed = (await box(stack(page))).height
		await cards(page).nth(0).hover()
		await expect
			.poll(async () => (await box(stack(page))).height)
			.toBeCloseTo(3 * 44 + 2 * 8, 0)
		await settle(stack(page))
		const [a, b] = [
			await box(cards(page).nth(0)),
			await box(cards(page).nth(1)),
		]
		expect(a.height).toBeCloseTo(44, 0)
		expect(a.y - b.y).toBeCloseTo(44 + 8, 0)
		await page.mouse.move(2, 2)
		await expect
			.poll(async () => (await box(stack(page))).height)
			.toBeCloseTo(collapsed, 0)
		done()
	})

	test('keyboard focus on a card fans the stack out and shows its actions', async ({
		page,
	}) => {
		const done = await open(page)
		await settle(stack(page))
		await cards(page).nth(0).focus()
		await expect
			.poll(async () => (await box(stack(page))).height)
			.toBeCloseTo(3 * 44 + 2 * 8, 0)
		await expect(
			cards(page).nth(0).getByRole('button', { name: /^Edit/ }),
		).toBeVisible()
		done()
	})

	test('edit brings a card back into the composer, remove drops it', async ({
		page,
	}) => {
		const done = await open(page)
		await fan(page)
		await cards(page).nth(1).hover()
		await cards(page).nth(1).getByRole('button', { name: /^Edit/ }).click()
		await expect(field(page)).toHaveValue('Tighten the spacing')
		await expect(cards(page)).toHaveCount(2)
		await expect(readout(page, 'queue')).not.toContainText('Tighten')
		await cards(page).nth(0).hover()
		await cards(page)
			.nth(0)
			.getByRole('button', { name: /^Remove/ })
			.click()
		await expect(cards(page)).toHaveCount(1)
		await expect(readout(page, 'queue')).toHaveText(/^Audit the color contrast/)
		done()
	})

	test('double click edits a card', async ({ page }) => {
		const done = await open(page)
		await cards(page).nth(0).hover()
		await cards(page)
			.nth(0)
			.dblclick({ position: { x: 60, y: 22 } })
		await expect(field(page)).toHaveValue('Match these mockups')
		await expect(cards(page)).toHaveCount(2)
		done()
	})

	test('Send now steers the card into the reply through the composer and removes it', async ({
		page,
	}) => {
		const done = await open(page)
		await fan(page)
		await cards(page).nth(1).hover()
		await cards(page)
			.nth(1)
			.getByRole('button', { name: /^Send now/ })
			.click()
		await expect(readout(page, 'reason')).toHaveText('steer')
		await expect(readout(page, 'sent')).toContainText('Tighten the spacing')
		await expect(cards(page)).toHaveCount(2)
		await expect(readout(page, 'queue')).not.toContainText('Tighten')
		done()
	})

	test('without onSteer the cards have no Send now', async ({ page }) => {
		const done = await open(page, 'without-send-now')
		await cards(page).nth(0).hover()
		await expect(
			cards(page).nth(0).getByRole('button', { name: /^Edit/ }),
		).toBeVisible()
		await expect(page.getByRole('button', { name: /^Send now/ })).toHaveCount(0)
		done()
	})
	test('label props localize the stack, its cards and their buttons', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'patterns-agents-queued-stack--localized')
		await expect(
			page.getByRole('group', { name: 'Messages en attente', exact: true }),
		).toBeVisible()
		const card = page.getByRole('group', {
			name: 'Message en attente 1 sur 3 : Match these mockups',
		})
		await expect(card).toBeVisible()
		await expect(page.getByLabel(/^3 messages en attente$/)).toBeVisible()
		await card.hover()
		await expect(card.getByRole('button', { name: /^Modifier/ })).toBeVisible()
		await expect(card.getByRole('button', { name: /^Retirer/ })).toBeVisible()
		await expect(
			card.getByRole('button', { name: /^Envoyer maintenant/ }),
		).toBeVisible()
		expect(errors).toEqual([])
	})

	test('long queue (12 messages on 900×700) bounds the expanded fan and keeps every card’s actions reachable via ScrollArea', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await page.setViewportSize({ width: 900, height: 700 })
		await openStory(page, 'patterns-agents-queued-stack--long-queue')
		await expect(cards(page)).toHaveCount(12)
		await settle(stack(page))

		// Hover the head card to expand the 12-message fan.
		await cards(page).nth(0).hover()
		await expect
			.poll(async () => (await box(stack(page))).height)
			.toBeGreaterThan(200)
		await settle(stack(page))

		// The expanded stack frame must stay inside the canvas (y >= 0).
		const frame = await box(stack(page))
		expect(frame.y).toBeGreaterThanOrEqual(8)
		// It must be bounded below the uncapped 12-card height (12*44 + 11*8 = 616px).
		expect(frame.height).toBeLessThan(616)

		// The head card (1 of 12) starts visible inside the bounded frame.
		const head = await box(cards(page).nth(0))
		expect(head.y).toBeGreaterThanOrEqual(frame.y)
		expect(head.y + head.height).toBeLessThanOrEqual(frame.y + frame.height + 1)

		// Scroll upward inside the bounded list to reach card 12 of 12.
		await page.mouse.wheel(0, -1200)
		await expect
			.poll(async () => {
				const b = await box(cards(page).nth(11))
				return (
					b.y >= frame.y - 1 && b.y + b.height <= frame.y + frame.height + 1
				)
			})
			.toBe(true)

		// Card 12 is now inside the visible viewport and inside the stack frame.
		const last = cards(page).nth(11)
		const lastBox = await box(last)
		expect(lastBox.y).toBeGreaterThanOrEqual(frame.y - 1)
		expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(
			frame.y + frame.height + 1,
		)

		// Hover card 12 and verify its Edit / Send now / Remove actions are visible & clickable.
		await last.hover()
		await expect(last.getByRole('button', { name: /^Edit/ })).toBeVisible()
		await expect(last.getByRole('button', { name: /^Send now/ })).toBeVisible()
		const removeLast = last.getByRole('button', { name: /^Remove/ })
		await expect(removeLast).toBeVisible()
		await removeLast.click()
		await expect(cards(page)).toHaveCount(11)
		expect(errors).toEqual([])
	})
})

test('touch: a tap fans the pile out and Collapse folds it again', async ({
	browser,
	baseURL,
}) => {
	const context = await browser.newContext({
		baseURL,
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 },
	})
	const page = await context.newPage()
	try {
		const done = await open(page)
		await settle(stack(page))
		const folded = (await box(stack(page))).height
		// The card's body: its middle is the actions.
		await cards(page)
			.nth(0)
			.tap({ position: { x: 60, y: 22 } })
		const collapse = page.getByRole('button', {
			name: 'Collapse queued messages',
		})
		await expect(collapse).toBeVisible()
		await expect
			.poll(async () => (await box(stack(page))).height)
			.toBeGreaterThan(130)
		await collapse.tap()
		await expect(collapse).toHaveCount(0)
		await expect
			.poll(async () => (await box(stack(page))).height)
			.toBeCloseTo(folded, 0)
		done()
	} finally {
		await context.close()
	}
})
