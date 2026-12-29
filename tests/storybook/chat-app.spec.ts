import { expect, test, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Patterns/Agents/Chat App: the agent patterns composed in the Sidebar shell.
const open = (page: Page) =>
	openStory(page, 'patterns-agents-chat-app--default')
const composer = (page: Page) => page.getByRole('textbox', { name: 'Message' })

test('the shell: sidebar tree, message rail and a working sidebar toggle', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 900 })
	const errors = collectErrors(page)
	await open(page)
	await expect(
		page.getByRole('button', { name: 'Checkout audit' }),
	).toBeVisible()
	// The rail lists the turns MessageScroller found.
	await expect(
		page
			.getByRole('navigation', { name: 'Message navigation' })
			.getByRole('button'),
	).toHaveCount(3)
	await page.getByRole('button', { name: 'Toggle Sidebar' }).click()
	await expect(
		page.getByRole('button', { name: 'Checkout audit' }),
	).not.toBeInViewport()
	expect(errors).toEqual([])
})

test('approving the tool runs it, then shows the diff, the code, the image and the question', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await open(page)
	await page.getByRole('button', { name: 'Allow once' }).click()
	// Status titles roll letter by letter: the whole string is the reader's copy.
	await expect(page.getByText('Running checkout checks').first()).toBeAttached()
	await expect(page.getByText('Checkout checks passed').first()).toBeAttached({
		timeout: 5_000,
	})
	await expect(page.getByText('checkout/submit.ts').first()).toBeVisible()
	await expect(page.getByText('validation.ts').first()).toBeVisible()
	await expect(
		page.getByText('The checkout patch is ready for review.').first(),
	).toBeVisible()
	await page
		.getByRole('radio', { name: /Ship the focused checkout fix/ })
		.click()
	const finish = page.getByRole('button', { name: /Finish/ })
	if (await finish.isVisible()) await finish.click()
	await expect(
		page.getByText('Release direction sent to the agent.'),
	).toBeVisible()
	expect(errors).toEqual([])
})

test('denying the tool runs nothing', async ({ page }) => {
	await open(page)
	await page.getByRole('button', { name: 'Deny' }).click()
	await expect(
		page.getByText('Checkout checks were not run').first(),
	).toBeAttached()
	await expect(page.getByText('Checkout checks passed')).toHaveCount(0)
})

test('a sent message waits, streams the reply, and Stop ends a stream early', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await open(page)
	await composer(page).fill('Keep the patch small')
	await composer(page).press('Enter')
	await expect(page.getByText('Keep the patch small')).toBeVisible()
	await expect(
		page.getByText('Reviewing your direction').first(),
	).toBeAttached()
	await expect(
		page.getByText(
			/run the same validation path before preparing the release\./,
		),
	).toBeVisible({ timeout: 5_000 })

	await composer(page).fill('One more pass')
	await composer(page).press('Enter')
	const stop = page.getByRole('button', { name: /Stop/ })
	await expect(stop).toBeVisible()
	await page.waitForTimeout(700)
	await stop.click()
	await expect(page.getByRole('button', { name: /Send/ })).toBeVisible()
	// The cut reply keeps what streamed and never finishes on its own.
	await page.waitForTimeout(1500)
	await expect(
		page.getByText(
			/run the same validation path before preparing the release\./,
		),
	).toHaveCount(1)
	expect(errors).toEqual([])
})

test('the model picker and the actions menu', async ({ page }) => {
	await open(page)
	await page.getByRole('button', { name: 'Model: Balanced' }).click()
	await page.getByRole('menuitemradio', { name: 'Deep reasoning' }).click()
	await expect(
		page.getByRole('button', { name: 'Model: Deep reasoning' }),
	).toBeVisible()
	await expect(page.getByRole('menu')).toHaveCount(0)
	await page.getByRole('button', { name: 'Add to prompt' }).click()
	await expect(
		page.getByRole('menuitem', { name: 'Use a skill' }),
	).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(page.getByRole('menuitem')).toHaveCount(0)
})

test('the expanded preview fills the window and Escape returns', async ({
	page,
}) => {
	await open(page)
	const toggle = page.getByRole('button', { name: 'Expand preview' })
	await toggle.click()
	const preview = page.getByRole('dialog', { name: 'Chat app preview' })
	await expect(preview).toHaveAttribute('aria-modal', 'true')
	const box = await preview.boundingBox()
	expect(box?.width).toBe(page.viewportSize()?.width)
	await page.keyboard.press('Escape')
	await expect(preview).not.toHaveAttribute('aria-modal', 'true')
	await expect(
		page.getByRole('button', { name: 'Expand preview' }),
	).toBeFocused()
})
