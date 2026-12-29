import { expect, test, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

const id = (story: string) => `patterns-agents-ask-user-questions--${story}`
// The fluid rows stack an invisible semibold copy of the title: click the visible one.
const row = (page: Page, title: string) =>
	page.getByRole('radio', { name: new RegExp(title) })
// The story's frame around the card (a test marker; the card itself has no slot).
const card = (page: Page) => page.getByTestId('ask-user-questions')
const counter = (page: Page, text: string) =>
	expect(card(page)).toContainText(text)

test('single-select answers and advances; Back keeps the answer; Skip moves on', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, id('multiple-questions'))
	await counter(page, 'Question 1 of 4')
	await expect(page.getByRole('radiogroup')).toHaveAccessibleName(
		"What's your role?",
	)
	await expect(card(page).getByRole('button', { name: 'Back' })).toHaveCount(0)
	await row(page, 'Engineer').click()
	await counter(page, 'Question 2 of 4')
	await card(page).getByRole('button', { name: 'Back' }).click()
	await counter(page, 'Question 1 of 4')
	await expect(row(page, 'Engineer')).toHaveAttribute('aria-checked', 'true')
	await card(page).getByRole('button', { name: /Skip/ }).click()
	await counter(page, 'Question 2 of 4')
	expect(errors).toEqual([])
})

test('1-9 answer without focus and the arrows walk the rows', async ({
	page,
}) => {
	await openStory(page, id('multiple-questions'))
	await page.keyboard.press('2')
	await counter(page, 'Question 2 of 4')
	await card(page).getByRole('button', { name: 'Back' }).click()
	await expect(row(page, 'Engineer')).toHaveAttribute('aria-checked', 'true')
	// One tab stop (the selected row); ArrowDown/Up and Home/End move between rows.
	await row(page, 'Engineer').focus()
	await page.keyboard.press('ArrowDown')
	await expect(row(page, 'PM')).toBeFocused()
	await page.keyboard.press('End')
	await expect(row(page, 'Researcher')).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(row(page, 'Designer')).toBeFocused()
	// Right skips ahead, Left goes back.
	await page.keyboard.press('ArrowRight')
	await counter(page, 'Question 2 of 4')
	await page.keyboard.press('ArrowLeft')
	await counter(page, 'Question 1 of 4')
})

test('multi-select needs a choice, toggles, and commits with the keyboard', async ({
	page,
}) => {
	await openStory(page, id('multi-select'))
	const group = page.getByRole('group')
	const next = card(page).getByRole('button', { name: /Continue/ })
	await expect(next).toBeDisabled()
	await group.getByRole('checkbox', { name: /Dark mode/ }).click()
	await group.getByRole('checkbox', { name: /Performance/ }).click()
	await expect(next).toBeEnabled()
	await group.getByRole('checkbox', { name: /Accessibility/ }).click()
	await expect(group.getByRole('checkbox', { name: /Dark mode/ })).toBeChecked()
	// The arrows walk the checkbox rows too, and Enter toggles the focused one.
	await page.keyboard.press('ArrowDown')
	await expect(
		group.getByRole('checkbox', { name: /Performance/ }),
	).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(
		group.getByRole('checkbox', { name: /Performance/ }),
	).not.toBeChecked()
	await page.keyboard.press('Enter')
	await page.keyboard.press('ControlOrMeta+Enter')
	await counter(page, 'Question 2 of 3')
})

test('other row: Enter submits the typed answer, and Back brings it back', async ({
	page,
}) => {
	await openStory(page, id('with-other'))
	const field = page.getByRole('textbox', {
		name: 'Describe in your own words',
	})
	await field.click()
	await field.fill('Too many tabs')
	await field.press('Enter')
	await counter(page, 'Question 2 of 3')
	await card(page).getByRole('button', { name: 'Back' }).click()
	await expect(
		page.getByRole('textbox', { name: 'Describe in your own words' }),
	).toHaveValue('Too many tabs')
})

test('free text focuses itself, validates on submit and clears on edit', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, id('free-text-validation'))
	const field = page.getByRole('textbox', { name: 'Your work email?' })
	// A first question never pulls focus on load (the card may be off screen).
	await expect(field).not.toBeFocused()
	const finish = card(page).getByRole('button', { name: /Finish/ })
	await expect(finish).toBeDisabled()
	await field.fill('nope')
	await finish.click()
	const alert = page.getByRole('alert')
	await expect(alert).toHaveText(
		'Please enter a valid email so we can reach out.',
	)
	await expect(field).toHaveAttribute('aria-invalid', 'true')
	await expect(field).toHaveAttribute(
		'aria-describedby',
		(await alert.getAttribute('id'))!,
	)
	await field.fill('nope@')
	await expect(alert).toHaveCount(0)
	await expect(field).not.toHaveAttribute('aria-invalid', 'true')
	expect(errors).toEqual([])
})

test('free text: a multi-line field grows and ⌘/⌃+Enter commits', async ({
	page,
}) => {
	await openStory(page, id('free-text'))
	// First question is single-line: plain Enter submits.
	const first = page.getByRole('textbox', {
		name: 'What should we call your workspace?',
	})
	await first.fill('Acme')
	await first.press('Enter')
	await counter(page, 'Question 2 of 3')
	const goal = page.getByRole('textbox', {
		name: "Describe what you're hoping to build.",
	})
	// Reached by a step, the next free-text field takes focus.
	await expect(goal).toBeFocused()
	const box = await goal.boundingBox()
	await goal.fill('line one\nline two\nline three\nline four')
	await expect
		.poll(async () => (await goal.boundingBox())!.height)
		.toBeGreaterThan(box!.height + 20)
	// Enter that ends an IME composition is the input method's, not a commit.
	await goal.evaluate((field) =>
		field.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'Enter',
				metaKey: true,
				ctrlKey: true,
				isComposing: true,
				bubbles: true,
				cancelable: true,
			}),
		),
	)
	await counter(page, 'Question 2 of 3')
	await goal.press('ControlOrMeta+Enter')
	await counter(page, 'Question 3 of 3')
	// The keyboard commit leaves focus in the card, on the next field.
	await expect(
		page.getByRole('textbox', { name: "Anything else you'd like us to know?" }),
	).toBeFocused()
	// A question that is not skippable has no Skip.
	await expect(card(page).getByRole('button', { name: /Skip/ })).toHaveCount(0)
})

test('chip on the left stays visible while the row is hovered', async ({
	page,
}) => {
	await openStory(page, id('chip-on-left'))
	const first = row(page, 'Designer')
	await first.hover()
	await expect(first.getByText('1', { exact: true })).toHaveCSS('opacity', '1')
})

test('controlled: the page owns the step and the answers', async ({ page }) => {
	await openStory(page, id('controlled'))
	await row(page, 'Engineer').click()
	await counter(page, 'Question 2 of 4')
	await card(page).getByRole('button', { name: /Skip/ }).click()
	await card(page).getByRole('button', { name: /Skip/ }).click()
	await card(page).getByRole('button', { name: /Skip/ }).click()
	// onComplete sends the page back to the first question, answers kept.
	await counter(page, 'Question 1 of 4')
	await expect(row(page, 'Engineer')).toHaveAttribute('aria-checked', 'true')
})

test('playground args switch the question type and the layout', async ({
	page,
}) => {
	await openStory(
		page,
		id('playground'),
		{},
		{ type: 'freeText', multiline: false, count: '2' },
	)
	await counter(page, 'Question 1 of 2')
	await expect(page.getByRole('textbox')).toBeVisible()
	await openStory(
		page,
		id('playground'),
		{},
		{ layout: 'stacked', chip: 'left', multiSelect: true },
	)
	await expect(page.getByRole('group')).toBeVisible()
	await expect(page.getByRole('checkbox').first()).toBeVisible()
})

test('a verdict is one question: approve, reject, or request changes', async ({
	page,
}) => {
	await openStory(page, id('approval-decision'))
	await row(page, 'Reject').click()
	await expect(page.getByText('Publishing was declined.')).toBeVisible()
	await openStory(page, id('approval-decision'))
	await page
		.getByRole('textbox', { name: 'Request changes…' })
		.fill('Rename it')
	await page.getByRole('textbox', { name: 'Request changes…' }).press('Enter')
	await expect(page.getByText('Changes requested: Rename it')).toBeVisible()
})

test('compact and pill follow the toolbar without errors', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, id('stacked-layout'), {
		size: 'compact',
		shape: 'pill',
	})
	const rowBox = await row(page, 'Marketing site').boundingBox()
	expect(rowBox!.height).toBeGreaterThanOrEqual(48)
	expect(rowBox!.height).toBeLessThan(56 + 20)
	expect(errors).toEqual([])
})

test('a parent that echoes answers late never rolls the card back (c456e070)', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, id('late-parent'))
	const field = page.getByRole('textbox', {
		name: 'Describe in your own words',
	})
	const deliver = page.getByRole('button', { name: /Deliver next/ })
	const darkMode = page.getByRole('checkbox', { name: /Dark mode/ })
	// Three writes the parent has not echoed yet: text, a check, more text.
	await field.fill('a')
	await darkMode.click()
	await field.fill('ab')
	await expect(deliver).toHaveText('Deliver next (3)')
	// The parent echoes the oldest one (text "a", no check): the card stays put.
	await deliver.click()
	await expect(page.locator('[data-readout="answers"]')).toHaveText('none | a')
	await expect(field).toHaveValue('ab')
	await expect(darkMode).toBeChecked()
	// The next write builds on the newest answers, not on the late echo.
	await field.fill('abc')
	await deliver.click()
	await deliver.click()
	await deliver.click()
	await expect(page.locator('[data-readout="answers"]')).toHaveText('dm | abc')
	expect(errors).toEqual([])
})

test('a held digit answers one question, not one per auto-repeat', async ({
	page,
}) => {
	await openStory(page, id('multiple-questions'))
	await counter(page, 'Question 1 of 4')
	await page.keyboard.down('1')
	await page.keyboard.down('1')
	await page.keyboard.down('1')
	await page.keyboard.up('1')
	await counter(page, 'Question 2 of 4')
})

test('Continue after Skip and Back commits the answer, not the skip; focus stays in the card', async ({
	page,
}) => {
	await openStory(page, id('multi-select'))
	const readout = page.locator('[data-readout="first"]')
	await page.getByRole('checkbox', { name: /Dark mode/ }).click()
	await card(page).getByRole('button', { name: /Skip/ }).click()
	await expect(readout).toHaveText('dm (skipped)')
	await card(page).getByRole('button', { name: 'Back' }).click()
	const next = card(page).getByRole('button', { name: /Continue/ })
	await next.focus()
	await page.keyboard.press('Enter')
	await counter(page, 'Question 2 of 3')
	await expect(readout).toHaveText('dm')
	// A keyboard commit from the footer hands focus to the next question.
	await expect(page.getByRole('checkbox').first()).toBeFocused()
})
