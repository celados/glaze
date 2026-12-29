import { expect, test, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// The Toast on UI SDK (docs/ui-sdk-migration/components/toast.md): what a user
// and assistive technology observe. Keyboard scenarios as data are in
// tests/conformance/toast.contract.ts.

const toastBox = (page: Page, name: string) =>
	page
		.getByRole('listitem')
		.filter({ hasText: name })
		.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect)

/** Resolves once every toast's running transition (enter, restack) finished. */
const settled = (page: Page) =>
	page
		.locator('[data-slot="toast"]')
		.evaluateAll((toasts) =>
			Promise.all(
				toasts.flatMap((toast) =>
					toast.getAnimations().map((animation) => animation.finished),
				),
			).then(() => undefined),
		)

// The region's containing block (the viewport less Storybook's stable
// scrollbar gutter), read off the region's own used insets.
const containingBlock = (page: Page) =>
	page
		.locator('[data-slot="toast-region"]')
		.first()
		.evaluate((node) => {
			const style = getComputedStyle(node)
			const box = node.getBoundingClientRect()
			const px = (value: string) => Number.parseFloat(value)
			return {
				width: px(style.left) + box.width + px(style.right),
				height: px(style.top) + box.height + px(style.bottom),
			}
		})

test('a toast shows its title and description in the Notifications region, bottom right, newest in front', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toast--default')
	await page.getByRole('button', { name: 'Create event' }).click()
	const region = page.getByRole('region', { name: 'Notifications' })
	await expect(region).toBeVisible()
	await expect(region).toHaveAttribute('aria-keyshortcuts', 'F6')
	const first = region.getByRole('listitem').filter({ hasText: 'Event 1' })
	await expect(first).toHaveAccessibleName('Event 1 created')
	await expect(first).toHaveAccessibleDescription('Friday, June 12 at 10:00 AM')
	// 24px from the bottom and right edges once it has slid in.
	await expect
		.poll(async () => {
			const box = await toastBox(page, 'Event 1')
			const block = await containingBlock(page)
			return [
				box.width,
				Math.round(block.height - (box.y + box.height)),
				Math.round(block.width - (box.x + box.width)),
			]
		})
		.toEqual([356, 24, 24])

	await page.getByRole('button', { name: 'Create event' }).click()
	const second = region.getByRole('listitem').filter({ hasText: 'Event 2' })
	await expect(second).toHaveAttribute('data-front', '')
	await expect(first).not.toHaveAttribute('data-front', '')
	expect(errors).toEqual([])
})

test('the stack peeks out collapsed and fans out on hover', async ({
	page,
}) => {
	await openStory(page, 'fluid-toast--default')
	for (let i = 0; i < 3; i++)
		await page.getByRole('button', { name: 'Create event' }).click()
	await expect(page.getByRole('listitem')).toHaveCount(3)
	await page.mouse.move(10, 10)
	// Measure the settled stack: mid-entry the newest is still below its place,
	// and a pointer aimed there ends up under no toast once it lands.
	await settled(page)
	await expect
		.poll(async () => {
			const front = await toastBox(page, 'Event 3')
			const behind = await toastBox(page, 'Event 2')
			// It peeks 10px out, less the 5% it shrinks around its centre.
			const peek = front.y - behind.y
			return peek > 6 && peek <= 10
		})
		.toBe(true)
	const front = await toastBox(page, 'Event 3')
	await page.mouse.move(front.x + 20, front.y + 20)
	await expect(
		page.getByRole('region', { name: 'Notifications' }),
	).toHaveAttribute('data-expanded', '')
	await expect
		.poll(async () => {
			const top = await toastBox(page, 'Event 3')
			const below = await toastBox(page, 'Event 2')
			return top.y - (below.y + below.height) > 0
		})
		.toBe(true)
})

test('Types: each type shows its status glyph', async ({ page }) => {
	await openStory(page, 'fluid-toast--types')
	await page.getByRole('button', { name: 'Error' }).click()
	const error = page.getByRole('listitem').filter({ hasText: 'Upload failed' })
	await expect(error).toHaveAttribute('data-type', 'error')
	await expect(error.locator('svg').first()).toBeVisible()
})

test('Actions: the action and cancel run their callbacks and dismiss', async ({
	page,
}) => {
	await openStory(page, 'fluid-toast--actions')
	await page.getByRole('button', { name: 'Archive' }).click()
	const toast = page
		.getByRole('listitem')
		.filter({ hasText: 'Message archived' })
	await toast.getByRole('button', { name: 'Undo' }).click()
	await expect(page.locator('[data-readout="log"]')).toHaveText('undone')
	await expect(toast).toHaveCount(0)
	await page.getByRole('button', { name: 'Archive' }).click()
	await toast.getByRole('button', { name: 'Dismiss' }).click()
	await expect(page.locator('[data-readout="log"]')).toHaveText('dismissed')
	await expect(toast).toHaveCount(0)
})

test('Promise: a promise toast turns into success or error in place', async ({
	page,
}) => {
	await openStory(page, 'fluid-toast--promise')
	await page.getByRole('button', { name: 'Save', exact: true }).click()
	const toast = page.getByRole('listitem')
	await expect(toast).toHaveText('Saving…')
	await expect(toast).toHaveAttribute('data-type', 'loading')
	await page.getByTestId('resolve').click()
	await expect(toast).toHaveText('Saved')
	await expect(toast).toHaveAttribute('data-type', 'success')
})

test('Position: top center sits on the top edge, centered', async ({
	page,
}) => {
	await openStory(
		page,
		'fluid-toast--position',
		{},
		{
			side: 'top',
			align: 'center',
		},
	)
	await page.getByRole('button', { name: 'Show' }).click()
	await expect
		.poll(async () => {
			const box = await toastBox(page, 'On the top center')
			const { width } = await containingBlock(page)
			return [
				Math.round(box.y),
				Math.round(box.height),
				Math.abs(box.x + box.width / 2 - width / 2) < 2,
			]
		})
		// A toast with a title only is its padding and one line tall.
		.toEqual([24, 44, true])
})

test('CloseButton: an × named by closeLabel dismisses the toast', async ({
	page,
}) => {
	await openStory(page, 'fluid-toast--close-button')
	await page.getByRole('button', { name: 'Invite' }).click()
	const toast = page.getByRole('listitem').filter({ hasText: 'Invite sent' })
	await toast.getByRole('button', { name: 'Dismiss' }).click()
	await expect(toast).toHaveCount(0)
})

test('the hotkey focuses the newest toast and Escape dismisses it', async ({
	page,
}) => {
	await openStory(page, 'fluid-toast--close-button')
	const invite = page.getByRole('button', { name: 'Invite' })
	await invite.click()
	await page.keyboard.press('F6')
	const toast = page.getByRole('listitem').filter({ hasText: 'Invite sent' })
	await expect(toast).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(toast).toHaveCount(0)
	await expect(invite).toBeFocused()
})

test('reduced motion keeps the fades and drops the travel', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await openStory(page, 'fluid-toast--default')
	await page.getByRole('button', { name: 'Create event' }).click()
	expect(
		await page
			.getByRole('listitem')
			.evaluate((node) => getComputedStyle(node).transitionProperty),
	).toBe('opacity')
})

test('composed from the layers: the same region, names and stack look as the pre-bound one', async ({
	page,
}) => {
	await openStory(page, 'fluid-toast--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		await page.getByRole('button', { name, exact: true }).click()
		const region = page.getByRole('region', { name: `${name} notifications` })
		const toast = region.getByRole('listitem')
		await expect(toast).toHaveAccessibleName(`${name} toast`)
		await expect(toast).toHaveAccessibleDescription('From the layers')
		expect(
			await toast.evaluate((node) => [
				node.getBoundingClientRect().width,
				getComputedStyle(node).borderTopLeftRadius,
			]),
		).toEqual([356, '12px'])
	}
})
