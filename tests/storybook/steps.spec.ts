import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Steps (patterns/blocks/steps) through
// stories/patterns/blocks/steps.stories.tsx: the scenarios of the deleted
// Fluid/Steps spec, rewritten for the pattern's DOM (an `<ol>` whose current
// step carries `aria-current="step"`), plus navigation, completion, vertical
// layout and the keyboard.

const setupDone = 'All set. The workspace is ready.'

const id = (story: string) => `patterns-blocks-steps--${story}`

const style = (loc: Locator, prop: string) =>
	loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop)

const list = (page: Page) => page.getByRole('list', { name: 'Steps' })
const items = (page: Page) => list(page).getByRole('listitem')
const current = (page: Page) => list(page).locator('[aria-current="step"]')
/** The numbered disc of the step at `index` (decorative, so found by text). */
const disc = (page: Page, index: number) =>
	items(page)
		.nth(index)
		.getByText(String(index + 1), { exact: true })

test('the indicator shows complete, current and upcoming', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, id('second'))
	await expect(items(page)).toHaveCount(3)
	await expect(current(page)).toHaveText(/^2?Workspace$/)
	// Complete: the ink disc; current: a ring on a clear disc; upcoming: muted.
	const fills = await Promise.all(
		[0, 1, 2].map((index) => style(disc(page, index), 'background-color')),
	)
	expect(fills[0]).not.toBe('rgba(0, 0, 0, 0)')
	expect(fills[1]).toBe('rgba(0, 0, 0, 0)')
	expect(fills[2]).toBe('rgba(0, 0, 0, 0)')
	expect(await style(disc(page, 1), 'box-shadow')).not.toBe(
		await style(disc(page, 2), 'box-shadow'),
	)
	// A complete step says so to a screen reader.
	await expect(items(page).nth(0)).toContainText('Account, completed')
	await expect(
		page.getByText('Name the workspace your team shares.'),
	).toBeVisible()
	await expect(
		page.getByText('Create the account you sign in with.'),
	).toBeHidden()
	expect(errors).toEqual([])
})

test('steps not yet reached are muted, not dimmed', async ({ page }) => {
	await openStory(page, id('first'))
	const reached = items(page).nth(0).getByText('Account', { exact: true })
	const upcoming = items(page).nth(2).getByText('Invite', { exact: true })
	expect(await style(upcoming, 'opacity')).toBe('1')
	expect(await style(upcoming, 'color')).not.toBe(await style(reached, 'color'))
})

test('a linear flow has no pressable step: no buttons, no hover', async ({
	page,
}) => {
	await openStory(page, id('second'))
	const nav = page.getByRole('button')
	// Only Back and Next.
	await expect(nav).toHaveCount(2)
	for (const index of [0, 1, 2]) {
		const step = items(page).nth(index).locator(':scope > span').first()
		const rest = {
			background: await style(step, 'background-color'),
			color: await style(step, 'color'),
		}
		await step.hover()
		await page.waitForTimeout(200)
		expect(await style(step, 'background-color')).toBe(rest.background)
		expect(await style(step, 'color')).toBe(rest.color)
		expect(await style(step, 'cursor')).toBe('default')
	}
	await items(page).nth(0).click()
	await expect(current(page)).toContainText('Workspace')
})

test('Back and Next move through the flow to the completed state', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, id('first'))
	const back = page.getByRole('button', { name: 'Back' })
	const next = page.getByRole('button', { name: 'Next' })
	const progress = page.getByRole('progressbar', { name: 'Progress' })
	const status = page.getByRole('status')

	// The first step: Back is disabled, but stays focusable.
	await expect(back).toHaveAttribute('aria-disabled', 'true')
	await expect(progress).toHaveAttribute('aria-valuenow', '0')
	await back.click({ force: true })
	await expect(current(page)).toContainText('Account')

	await next.click()
	await expect(current(page)).toContainText('Workspace')
	await expect(status).toHaveText('Step 2 of 3: Workspace')
	await expect(back).not.toHaveAttribute('aria-disabled', 'true')
	await next.click()
	await expect(current(page)).toContainText('Invite')
	await next.click()

	// Completed: no current step, every disc filled, the completed content,
	// a full track, Next disabled.
	await expect(current(page)).toHaveCount(0)
	await expect(status).toHaveText('All steps complete')
	await expect(page.getByText('All set. The workspace is ready.')).toBeVisible()
	await expect(page.getByText('Invite the people you work with.')).toBeHidden()
	await expect(progress).toHaveAttribute('aria-valuenow', '100')
	await expect(next).toHaveAttribute('aria-disabled', 'true')
	await expect(items(page).nth(2)).toContainText('Invite, completed')
	await next.click({ force: true })
	await expect(status).toHaveText('All steps complete')

	await back.click()
	await expect(current(page)).toContainText('Invite')
	expect(errors).toEqual([])
})

test('the complete story opens on the completed state', async ({ page }) => {
	await openStory(page, id('complete'))
	await expect(current(page)).toHaveCount(0)
	await expect(page.getByText('All set. The workspace is ready.')).toBeVisible()
	await expect(page.getByRole('button', { name: 'Next' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
})

test('a non-linear flow: every step is a button that jumps to it', async ({
	page,
}) => {
	await openStory(page, id('disabled-step'))
	const account = page.getByRole('button', { name: /^Account/ })
	await expect(current(page)).toContainText('Workspace')
	await account.hover()
	await expect
		.poll(() => style(account, 'background-color'))
		.not.toBe('rgba(0, 0, 0, 0)')
	expect(await style(account, 'cursor')).toBe('pointer')
	await account.click()
	await expect(current(page)).toContainText('Account')
	await expect(account).toHaveAttribute('aria-current', 'step')
})

test('a disabled step dims and takes no pointer input', async ({ page }) => {
	await openStory(page, id('disabled-step'))
	const invite = page.getByRole('button', { name: /^Invite/ })
	await expect(invite).toBeDisabled()
	expect(await style(invite, 'opacity')).toBe('0.5')
	expect(await style(invite, 'pointer-events')).toBe('none')
	await invite.click({ force: true })
	await expect(current(page)).toContainText('Workspace')
})

test('keyboard: Tab reaches each enabled step, Enter and Space press it', async ({
	page,
}) => {
	await openStory(page, id('disabled-step'))
	const account = page.getByRole('button', { name: /^Account/ })
	const workspace = page.getByRole('button', { name: /^Workspace/ })
	await page.keyboard.press('Tab')
	await expect(account).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(account).toHaveAttribute('aria-current', 'step')
	await page.keyboard.press('Tab')
	await expect(workspace).toBeFocused()
	await page.keyboard.press('Space')
	await expect(workspace).toHaveAttribute('aria-current', 'step')
	// The disabled Invite is skipped: Tab leaves the list.
	await page.keyboard.press('Tab')
	await expect(list(page).locator(':focus')).toHaveCount(0)
})

test('keyboard: a linear flow is walked with Next, and focus stays on it', async ({
	page,
}) => {
	await openStory(page, id('first'))
	const back = page.getByRole('button', { name: 'Back' })
	const next = page.getByRole('button', { name: 'Next' })
	// The steps are no tab stops: the first is Back (disabled, focusable).
	await page.keyboard.press('Tab')
	await expect(back).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(next).toBeFocused()
	for (const label of ['Workspace', 'Invite']) {
		await page.keyboard.press('Enter')
		await expect(current(page)).toContainText(label)
	}
	await page.keyboard.press('Enter')
	await expect(current(page)).toHaveCount(0)
	await expect(next).toBeFocused()
	await expect(next).toHaveAttribute('aria-disabled', 'true')
	await page.keyboard.press('Shift+Tab')
	await expect(back).toBeFocused()
	await page.keyboard.press('Space')
	await expect(current(page)).toContainText('Invite')
})

test('vertical: the list is a column beside the content', async ({ page }) => {
	await openStory(page, id('vertical'))
	const boxes = await Promise.all(
		[0, 1, 2].map((index) => disc(page, index).boundingBox()),
	)
	// The discs stack in one column.
	expect(boxes[0]!.x).toBe(boxes[1]!.x)
	expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height)
	expect(boxes[2]!.y).toBeGreaterThan(boxes[1]!.y + boxes[1]!.height)
	// The content sits to the right of the list.
	const content = await page
		.getByText('Create the account you sign in with.')
		.boundingBox()
	const listBox = await list(page).boundingBox()
	expect(content!.x).toBeGreaterThanOrEqual(listBox!.x + listBox!.width)
})

test('controlled: the app moves the step, and Next asks the app', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, id('controlled'))
	await expect(page.getByText('On step 1 of 3')).toBeVisible()
	await page.getByRole('button', { name: 'Go to step 2' }).click()
	await expect(current(page)).toContainText('Workspace')
	await expect(page.getByText('On step 2 of 3')).toBeVisible()
	await page.getByRole('button', { name: 'Next' }).click()
	await expect(current(page)).toContainText('Invite')
	await expect(page.getByText('On step 3 of 3')).toBeVisible()
	expect(errors).toEqual([])
})

test('keyboard: a Continue inside the panel moves focus to the next panel', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, id('continue-in-panel'))
	const panel = (label: string) => page.getByRole('group', { name: label })
	const visible = page.getByRole('button', { name: 'Continue' })
	await visible.focus()
	await page.keyboard.press('Enter')
	await expect(current(page)).toContainText('Workspace')
	// The hidden panel held focus: it lands on the new one, not on the page.
	await expect(panel('Workspace')).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(visible).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(panel('Invite')).toBeFocused()
	await page.keyboard.press('Tab')
	await page.keyboard.press('Enter')
	await expect(current(page)).toHaveCount(0)
	await expect(page.getByText(setupDone)).toBeVisible()
	await expect(page.getByText(setupDone)).toBeFocused()
	expect(errors).toEqual([])
})
