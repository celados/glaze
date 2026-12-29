import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Label on UI SDK (docs/ui-sdk-migration/components/label.md): the look and
// where the app's attributes land. Naming and the press reaching each kind of
// control are the conformance contract (tests/conformance/label.contract.ts).

const story = (name: string) => `fluid-label--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	await openStory(page, story(name))
	return () => expect(errors).toEqual([])
}

const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)

test('the label is the foreground ink; muted is the field ink', async ({
	page,
}) => {
	let done = await open(page, 'input')
	const ink = await css(page.locator('label', { hasText: 'Email' }), 'color')
	done()
	done = await open(page, 'muted')
	const muted = await css(
		page.locator('label', { hasText: 'Project name' }),
		'color',
	)
	expect(muted).not.toBe(ink)
	done()
})

test('a double click on a label selects no text', async ({ page }) => {
	const done = await open(page, 'switch-label')
	await page.getByText('Email me product updates').dblclick()
	expect(await page.evaluate(() => String(getSelection()))).toBe('')
	done()
})

test('a wrapped control sits before its text in a row', async ({ page }) => {
	const done = await open(page, 'wrapping')
	const label = page.locator('label', { hasText: 'Dark mode' })
	const control = page.getByRole('switch', { name: 'Dark mode' })
	const l = (await label.boundingBox())!
	const c = (await control.boundingBox())!
	expect(c.x).toBeLessThan(l.x + l.width / 2)
	expect(c.y).toBeGreaterThanOrEqual(l.y - 1)
	done()
})

test('native attributes, class and style land on the <label>', async ({
	page,
}) => {
	const done = await open(page, 'native-props')
	const label = page.getByTestId('native')
	expect(await label.evaluate((n) => n.tagName)).toBe('LABEL')
	await expect(label).toHaveAttribute('id', 'native-label')
	await expect(label).toHaveClass(/app-label/)
	expect(await css(label, 'letter-spacing')).not.toBe('normal')
	await expect(
		page.getByRole('textbox', { name: 'Native label' }),
	).toBeVisible()
	done()
})

test('composed from the layers: both labels name their group and focus its checked radio', async ({
	page,
}) => {
	const done = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed plan', 'Pre-bound plan']) {
		const group = page.getByRole('radiogroup', { name })
		await expect(group).toBeVisible()
		await page.getByText(name, { exact: true }).click()
		await expect(group.getByRole('radio', { name: 'Pro' })).toBeFocused()
	}
	expect(
		await css(page.getByText('Composed plan', { exact: true }), 'color'),
	).toBe(await css(page.getByText('Pre-bound plan', { exact: true }), 'color'))
	done()
})

test('an unmounted label leaves nothing behind', async ({ page }) => {
	const done = await open(page, 'radio-group-label')
	await skipOnDevServer(page)
	await page.getByText('Shipping speed').click()
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('label[for="label-speed"]'),
	)
	await expect
		.poll(() => detachedElements(page, 'label[for="label-speed"]'))
		.toBe(0)
	done()
})
