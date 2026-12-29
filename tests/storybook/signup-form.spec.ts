import { expect, test } from '@playwright/test'

import { openStory } from './story'

const submit = (page: import('@playwright/test').Page) =>
	page.getByRole('button', { name: 'Create account', exact: true })

async function fill(page: import('@playwright/test').Page, email: string) {
	await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Ada')
	await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email)
	const passwords = page.locator('input[autocomplete="new-password"]')
	await passwords.first().fill('TestPass123!')
	await passwords.last().fill('TestPass123!')
	const terms = page.getByRole('checkbox')
	await terms.focus()
	await terms.press('Space')
}

test('sign up validates, reveals passwords and submits real values', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-sign-up-form--default')
	await submit(page).click()
	await expect(page.getByText('Enter your name')).toBeVisible()
	const passwords = page.locator('input[autocomplete="new-password"]')
	await expect(passwords.first()).toHaveAccessibleName('Password')
	await expect(passwords.last()).toHaveAccessibleName('Confirm password')
	await fill(page, 'ada@example.com')
	await page.getByRole('button', { name: 'Show password' }).first().click()
	await expect(passwords.first()).toHaveAttribute('type', 'text')
	await submit(page).click()
	await expect(
		page.getByRole('button', { name: 'Account created', exact: true }),
	).toBeVisible()
})

test('a rejected submit shows the server message and stays editable', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-sign-up-form--default')
	await fill(page, 'taken@example.com')
	await submit(page).click()
	await expect(
		page.getByText('That email is already registered.'),
	).toBeVisible()
	await expect(
		page.getByRole('textbox', { name: 'Email', exact: true }),
	).toBeEditable()
})

test('a field error takes its reserved line: the fields below never move', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-sign-up-form--default')
	const name = page.getByRole('textbox', { name: 'Name', exact: true })
	const email = page.getByRole('textbox', { name: 'Email', exact: true })
	const before = (await email.boundingBox())!.y
	await name.focus()
	// Every frame from the blur that shows Name's error until it has faded in.
	const frames = await page.evaluate(async () => {
		const email = document.querySelector<HTMLInputElement>(
			'input[autocomplete="email"]',
		)!
		;(document.activeElement as HTMLElement).blur()
		const out: number[] = []
		const start = performance.now()
		while (performance.now() - start < 1000) {
			await new Promise(requestAnimationFrame)
			out.push(email.getBoundingClientRect().y)
			const error = [...document.querySelectorAll('#storybook-root div')].find(
				(el) => el.textContent === 'Enter your name.',
			)
			if (error && getComputedStyle(error).opacity === '1') break
		}
		return out
	})
	await expect(
		page.locator('#storybook-root').getByText('Enter your name.'),
	).toBeVisible()
	expect(frames.length).toBeGreaterThan(1)
	for (const y of frames) expect(y).toBe(before)
	expect((await email.boundingBox())!.y).toBe(before)
})

test('a valid name and email show the success tick', async ({ page }) => {
	await openStory(page, 'patterns-blocks-sign-up-form--default')
	// The tick is the drawn check in the control's box (mounted while the
	// field's `success` is true).
	const tick = (label: string) =>
		page
			.getByRole('textbox', { name: label, exact: true })
			.locator('xpath=..')
			.locator('svg:has(> path[pathLength])')
	await expect(tick('Name')).toBeHidden()
	await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Ada')
	await page.getByRole('textbox', { name: 'Email', exact: true }).focus()
	await expect(tick('Name')).toBeVisible()
	await page
		.getByRole('textbox', { name: 'Email', exact: true })
		.fill('ada@example.com')
	await page.getByRole('textbox', { name: 'Name', exact: true }).focus()
	await expect(tick('Email')).toBeVisible()
	// Cleared, the name shows its error instead of the tick.
	await page.getByRole('textbox', { name: 'Name', exact: true }).fill('')
	await expect(tick('Name')).toBeHidden()
	await expect(
		page.locator('#storybook-root').getByText('Enter your name.'),
	).toBeVisible()
})
