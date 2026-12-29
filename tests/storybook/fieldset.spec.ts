import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { collectErrors, openStory } from './story'

// Field Set on UI SDK (docs/ui-sdk-migration/components/fieldset.md): the
// frameless set, its legend, disabling and Glaze's layering. Names and
// disabled states are the conformance contract
// (tests/conformance/fieldset.contract.ts).

const story = (name: string) => `fluid-fieldset--${name}`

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

const style = (locator: Locator, property: string) =>
	locator.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), property)

test.describe('FieldSet', () => {
	test('frameless: no border or padding; the legend is the first line, the description under it', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const set = page.getByRole('group', { name: 'Address' })
		expect(await style(set, 'border-top-width')).toBe('0px')
		expect(await style(set, 'padding-top')).toBe('0px')
		const legend = await set.locator('legend').boundingBox()
		const box = await set.boundingBox()
		const description = await set
			.getByText('We need your address to deliver your order.')
			.boundingBox()
		expect(legend!.y).toBe(box!.y)
		expect(legend!.x).toBe(box!.x)
		expect(description!.y).toBeGreaterThanOrEqual(legend!.y + legend!.height)
		await expect(set).toHaveAccessibleDescription(
			'We need your address to deliver your order.',
		)
		done()
	})

	test('disabled: the legend dims once; the fields are left out of the form until enabled', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const legend = page.locator('legend')
		expect(await style(legend, 'opacity')).toBe('0.5')
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(page.locator('[data-readout="submitted"]')).toHaveText(
			'nothing',
		)
		await page
			.getByRole('checkbox', { name: 'Billing same as shipping' })
			.click()
		await expect.poll(() => style(legend, 'opacity')).toBe('1')
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(page.locator('[data-readout="submitted"]')).toHaveText(
			'billing-street=1 Infinite Loop&billing-city=Cupertino',
		)
		done()
	})

	test('a nested legend takes the field label look', async ({ page }) => {
		const done = await open(page, 'nested')
		const [outer, inner] = [0, 1].map((n) => page.locator('legend').nth(n))
		expect(await style(inner!, 'font-size')).not.toBe(
			await style(outer!, 'font-size'),
		)
		expect(await style(inner!, 'color')).toBe(
			await style(page.getByText('Display name'), 'color'),
		)
		done()
	})

	test('composed from the layers: the same name and disabled controls as the pre-bound set', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const set = page.getByRole('group', { name })
			await expect(set).toBeVisible()
			await expect(
				set.getByRole('textbox', { name: `${name} email` }),
			).toBeDisabled()
			expect(await style(set.locator('legend'), 'opacity')).toBe('0.5')
		}
		done()
	})
})
