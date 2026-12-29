import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Separator on UI SDK (docs/ui-sdk-migration/components/separator.md): the
// hairline's look along each axis and where the app's attributes land. Roles
// and orientation are the conformance contract
// (tests/conformance/separator.contract.ts).

const story = (name: string) => `fluid-separator--${name}`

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
const box = async (target: Locator) => (await target.boundingBox())!

test('a horizontal hairline runs across its container, 1px tall', async ({
	page,
}) => {
	const done = await open(page, 'horizontal')
	const line = page.getByTestId('profile')
	const b = await box(line)
	expect(b.height).toBe(1)
	expect(b.width).toBe(320)
	expect(await css(line, 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
	done()
})

test('a vertical line is 1px wide and as tall as the tallest item in its row', async ({
	page,
}) => {
	const done = await open(page, 'stacked-content')
	const row = page.getByTestId('stats')
	const lines = row.getByRole('separator')
	await expect(lines).toHaveCount(2)
	const rowBox = await box(row)
	for (const line of await lines.all()) {
		await expect(line).toHaveAttribute('data-orientation', 'vertical')
		const b = await box(line)
		expect(b.width).toBe(1)
		expect(b.height).toBe(rowBox.height)
	}
	done()
})

test('inset rows keep a gap from the card edges; strong takes the full border ink', async ({
	page,
}) => {
	let done = await open(page, 'rows')
	const line = page.getByRole('separator').first()
	const card = line.locator('..')
	expect((await box(line)).width).toBe((await box(card)).width - 16)
	done()
	done = await open(page, 'strong')
	expect(await css(page.getByTestId('strong'), 'background-color')).not.toBe(
		await css(page.getByTestId('hairline'), 'background-color'),
	)
	done()
})

test('decorative lines are drawn but skipped by assistive technology', async ({
	page,
}) => {
	const done = await open(page, 'decorative')
	await expect(page.getByRole('separator')).toHaveCount(0)
	const line = page.getByTestId('or-line')
	expect((await box(line)).height).toBe(1)
	expect((await box(line)).width).toBeGreaterThan(40)
	done()
})

test('label: a 20px row, the muted caption centered between two rules; it names the separator', async ({
	page,
}) => {
	const done = await open(page, 'labelled')
	const line = page.getByRole('separator', { name: 'Or continue with' })
	await expect(line).toBeVisible()
	expect((await box(line)).height).toBe(20)
	const label = line.getByText('Or continue with')
	expect(await css(label, 'font-size')).toBe('12px')
	expect(await css(label, 'color')).toBe('rgb(115, 115, 115)')
	const rules = await line.evaluate((node) =>
		['::before', '::after'].map((pseudo) => {
			const style = getComputedStyle(node, pseudo)
			return { height: style.height, width: parseFloat(style.width) }
		}),
	)
	for (const rule of rules) {
		expect(rule.height).toBe('1px')
		expect(rule.width).toBeGreaterThan(40)
	}
	// The label sits in the middle: the rules are equally long.
	expect(Math.abs(rules[0]!.width - rules[1]!.width)).toBeLessThan(1)
	// Decorative: no separator role, the label is read as text.
	const plain = page.getByTestId('labelled-decorative')
	await expect(plain).toHaveAttribute('role', 'none')
	await expect(plain).not.toHaveAttribute('aria-label')
	await expect(plain).toHaveText('Decorative')
	done()
})

test('native attributes, class, style and styles land on the render element', async ({
	page,
}) => {
	const done = await open(page, 'native-props')
	const line = page.getByTestId('native')
	expect(await line.evaluate((n) => n.tagName)).toBe('HR')
	await expect(line).toHaveAttribute('id', 'native-line')
	await expect(line).toHaveAttribute('data-slot', 'separator')
	await expect(line).toHaveClass(/app-line/)
	expect(await css(line, 'opacity')).toBe('0.5')
	// `styles` composes after Glaze's height.
	expect((await box(line)).height).toBe(2)
	done()
})

test('composed from the layers: the same role and hairline as the pre-bound separator', async ({
	page,
}) => {
	const done = await open(page, 'composed-from-the-layers')
	const composed = page.getByTestId('composed')
	const prebound = page.getByTestId('prebound')
	for (const line of [composed, prebound]) {
		await expect(line).toHaveAttribute('role', 'separator')
		await expect(line).toHaveAttribute('aria-orientation', 'horizontal')
		expect((await box(line)).height).toBe(1)
	}
	expect(await css(composed, 'background-color')).toBe(
		await css(prebound, 'background-color'),
	)
	done()
})
