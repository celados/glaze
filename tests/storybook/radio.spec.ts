import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// RadioGroup on UI SDK (docs/ui-sdk-migration/components/radio.md): the look,
// the group's layers and Glaze's layering. Keyboard, focus and ARIA are the
// conformance contract (tests/conformance/radio.contract.ts).

const story = (name: string) => `fluid-radio--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const dotOf = (radio: Locator) => radio.locator('[data-slot="radio-indicator"]')
/** The group's selected background (src/motion/fluid/group.ts). */
const selection = (page: Page) =>
	page.locator('[data-fluid-selection]:not([data-fluid-exiting])')

test.describe('RadioGroup', () => {
	test('a press checks one radio: the dot moves, the label turns semibold, the selected background follows', async ({
		page,
	}) => {
		const done = await open(page, 'basic')
		const email = page.getByRole('radio', { name: 'Email' })
		const sms = page.getByRole('radio', { name: 'Text message' })
		await expect(dotOf(email)).toHaveCount(1)
		await expect(dotOf(sms)).toHaveCount(0)
		const before = (await selection(page).boundingBox())!
		await page.getByText('Text message', { exact: true }).last().click()
		await expect(sms).toHaveAttribute('aria-checked', 'true')
		await expect(dotOf(sms)).toHaveCount(1)
		await expect(dotOf(email)).toHaveCount(0)
		await expect(page.locator('[data-readout="value"]')).toHaveText('sms')
		await expect(page.locator('[data-readout="reason"]')).toHaveText(
			'item-press',
		)
		const row = (await page.locator('label', { has: sms }).boundingBox())!
		await expect
			.poll(async () => Math.round((await selection(page).boundingBox())!.y))
			.toBe(Math.round(row.y))
		expect(before.y).toBeLessThan(row.y)
		const weight = (name: string) =>
			page
				.locator('label', { has: page.getByRole('radio', { name }) })
				.locator('span:not([aria-hidden])')
				.last()
				.evaluate((n) => getComputedStyle(n).fontVariationSettings)
		await expect
			.poll(() => weight('Text message'))
			.not.toBe(await weight('Email'))
		done()
	})

	test('a disabled radio dims its row; a disabled group dims every row', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const opacity = (name: string) =>
			page
				.locator('label', { has: page.getByRole('radio', { name }) })
				.evaluate((n) => getComputedStyle(n).opacity)
		expect(await opacity('Team')).toBe('0.5')
		expect(await opacity('Free')).toBe('1')
		expect(await opacity('Europe')).toBe('0.5')
		done()
	})

	test('a form submits the checked value, required blocks, Reset restores the default', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submitted = page.locator('[data-readout="submitted"]')
		await page.getByRole('button', { name: 'Order' }).click()
		await expect(submitted).toHaveText('none')
		await page.getByRole('radio', { name: 'Express' }).click()
		await page.getByRole('radio', { name: 'Small' }).click()
		await page.getByRole('button', { name: 'Order' }).click()
		await expect(submitted).toHaveText('size=s&delivery=express')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(page.getByRole('radio', { name: 'Medium' })).toHaveAttribute(
			'aria-checked',
			'true',
		)
		await expect(page.locator('[data-readout="reason"]')).toHaveText('reset')
		done()
	})

	test('a controller checks a radio from outside', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Use dark' }).click()
		await expect(page.getByRole('radio', { name: 'Dark' })).toHaveAttribute(
			'aria-checked',
			'true',
		)
		await expect(page.locator('[data-readout="value"]')).toHaveText('dark')
		done()
	})

	test('each accent colors its dot', async ({ page }) => {
		const done = await open(page, 'toned')
		const colors = await Promise.all(
			['Brand', 'Danger', 'Success'].map((name) =>
				dotOf(page.getByRole('radio', { name })).evaluate(
					(n) => getComputedStyle(n).backgroundColor,
				),
			),
		)
		expect(new Set(colors).size).toBe(3)
		done()
	})

	test('choice-card rows carry title, badge, one-line description and a trailing keycap that swaps to a tick when checked', async ({
		page,
	}) => {
		const done = await open(page, 'choice-card')
		const planGroup = page.getByRole('radiogroup', { name: 'Plan' })
		const starter = planGroup.getByRole('radio', { name: 'Starter' })
		const pro = planGroup.getByRole('radio', { name: 'Pro' })
		const enterprise = planGroup.getByRole('radio', { name: 'Enterprise' })

		// Accessible name is the title alone; badge and description describe it.
		await expect(pro).toHaveAttribute('aria-checked', 'true')
		await expect(pro).toHaveAccessibleDescription(
			'Recommended $20 per month for growing teams and shared workspaces.',
		)
		await expect(starter).toHaveAttribute('aria-checked', 'false')
		await expect(starter).toHaveAccessibleDescription(
			'Free for personal projects and prototypes.',
		)

		// Checked card shows the tick inside RadioIndicator; unchecked shows the keycap only.
		await expect(dotOf(pro).locator('svg')).toHaveCount(1)
		await expect(dotOf(starter)).toHaveCount(0)
		await expect(starter).toContainText('1')

		// Clicking anywhere on the Starter card checks it and moves the tick + checked border.
		const starterCard = planGroup.locator('label', {
			has: page.getByRole('radio', { name: 'Starter' }),
		})
		const borderBefore = await starterCard.evaluate(
			(n) => getComputedStyle(n).boxShadow,
		)
		await starterCard
			.getByText('Free for personal projects and prototypes.')
			.click()
		await expect(starter).toHaveAttribute('aria-checked', 'true')
		await expect(pro).toHaveAttribute('aria-checked', 'false')
		await expect(dotOf(starter).locator('svg')).toHaveCount(1)
		await expect(dotOf(pro)).toHaveCount(0)
		await expect(page.locator('[data-readout="plan"]')).toHaveText('starter')
		await expect
			.poll(() => starterCard.evaluate((n) => getComputedStyle(n).boxShadow))
			.not.toBe(borderBefore)

		// Arrow key moves selection to the next card.
		await page.keyboard.press('ArrowDown')
		await expect(pro).toHaveAttribute('aria-checked', 'true')
		await page.keyboard.press('ArrowDown')
		await expect(enterprise).toHaveAttribute('aria-checked', 'true')
		await expect(dotOf(enterprise).locator('svg')).toHaveCount(1)

		// Disabled choice card in the second group stays dimmed and uncheckable.
		const regionGroup = page.getByRole('radiogroup', {
			name: 'Deployment region',
		})
		// User-supplied aria-describedby merges with the badge and description ids.
		const us = regionGroup.getByRole('radio', { name: 'United States' })
		await expect(us).toHaveAccessibleDescription(
			'Included in all plans. Low latency Primary edge cluster in Ashburn, Virginia.',
		)
		// Display-only shortcut sets no aria-keyshortcuts.
		await expect(pro).not.toHaveAttribute('aria-keyshortcuts')

		const ap = regionGroup.getByRole('radio', { name: 'Asia Pacific' })
		await expect(ap).toBeDisabled()
		const apCard = regionGroup.locator('label', {
			has: page.getByRole('radio', { name: 'Asia Pacific' }),
		})
		expect(await apCard.evaluate((n) => getComputedStyle(n).opacity)).toBe(
			'0.5',
		)
		done()
	})

	test('composed from the layers: the same roles, names and checked states as the pre-bound group', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const prefix of ['Composed', 'Pre-bound']) {
			const group = page.getByRole('radiogroup', { name: `${prefix} range` })
			const day = group.getByRole('radio', { name: 'Day' })
			const week = group.getByRole('radio', { name: 'Week' })
			await expect(day).toHaveAttribute('aria-checked', 'false')
			await group.getByText('Day', { exact: true }).last().click()
			await expect(day).toHaveAttribute('aria-checked', 'true')
			await page.keyboard.press('ArrowDown')
			await expect(week).toBeFocused()
			await expect(week).toHaveAttribute('aria-checked', 'true')
			await expect(dotOf(week)).toHaveCount(1)
		}
		done()
	})

	test('unmounting leaves no radio or group layer alive', async ({ page }) => {
		const done = await open(page, 'basic')
		await skipOnDevServer(page)
		await page.getByRole('radio', { name: 'Phone call' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="radio"]'),
			)
			await switchStory(page, story('basic'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="radio"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="radio"]'),
		)
		await expect
			.poll(() =>
				detachedElements(page, '[data-slot^="radio"], [data-fluid-layer]'),
			)
			.toBe(0)
		done()
	})
})
