import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Meter on UI SDK (docs/ui-sdk-migration/components/meter.md): the capsule,
// the fill's share and its spring, the label row, and where the app's
// attributes land. Role, name and value are the conformance contract
// (tests/conformance/meter.contract.ts).

const story = (name: string) => `fluid-meter--${name}`

async function open(page: Page, name: string, globals = {}) {
	const errors = collectErrors(page)
	await openStory(page, story(name), globals)
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	return () => expect(errors).toEqual([])
}

const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)
const box = async (target: Locator) => (await target.boundingBox())!
const meter = (page: Page, name: string) =>
	page.getByRole('meter', { name, exact: true })
const part = (root: Locator, slot: string) =>
	root.locator(`[data-slot="meter-${slot}"]`)

/** How much of the track the fill covers, in %, from either edge. */
const share = (root: Locator, rtl = false) =>
	part(root, 'indicator').evaluate((fill, rtl) => {
		const track = fill.parentElement!.getBoundingClientRect()
		const b = fill.getBoundingClientRect()
		const covered = rtl
			? track.right - Math.max(b.left, track.left)
			: Math.min(b.right, track.right) - track.left
		return Math.round((covered / track.width) * 100)
	}, rtl)

/** A generated motion token at a Storybook tempo, in ms. */
function tokenMs(key: string, tempo: '1' | '5') {
	const file =
		tempo === '1'
			? '../../src/styles/tokens.stylex.ts'
			: '../../.storybook/motion-tempo.stylex.ts'
	const source = readFileSync(new URL(file, import.meta.url), 'utf8')
	const match = new RegExp(`\\b${key}: '([\\d.]+)(ms)?'`).exec(source)
	if (!match) throw new Error(`motion.${key} not found in ${file}`)
	return match[2] ? Number(match[1]) : Number(match[1]) * 1000
}

test('the label and value share a row over a 6px capsule; the fill covers the reading', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	const root = meter(page, 'Storage used')
	const label = await box(part(root, 'label'))
	const value = await box(part(root, 'value'))
	const track = await box(part(root, 'track'))
	expect(Math.abs(label.y - value.y)).toBeLessThan(2)
	expect(value.x).toBeGreaterThan(label.x + label.width)
	expect(track.y).toBeGreaterThan(label.y + label.height - 1)
	expect(track.height).toBe(6)
	expect(track.width).toBe(320)
	await expect(part(root, 'value')).toHaveText('68%')
	await expect.poll(() => share(root)).toBe(68)
	done()
})

test('empty, partial, full; a reading above the maximum fills the track', async ({
	page,
}) => {
	const done = await open(page, 'values')
	for (const [name, expected] of [
		['Empty', 0],
		['Partial', 35],
		['Full', 100],
		['Over', 100],
	] as const)
		await expect.poll(() => share(meter(page, name))).toBe(expected)
	done()
})

test('right to left the fill starts at the right', async ({ page }) => {
	const done = await open(page, 'rtl')
	const root = page.getByTestId('rtl')
	await expect.poll(() => share(root, true)).toBe(30)
	done()
})

test('a color takes the fill', async ({ page }) => {
	const done = await open(page, 'colors')
	const brand = await css(
		part(meter(page, 'Brand'), 'indicator'),
		'background-color',
	)
	// Unbranded, the brand fill is the ink, as `gray` is.
	for (const name of ['Warning', 'Danger'])
		expect(
			await css(part(meter(page, name), 'indicator'), 'background-color'),
		).not.toBe(brand)
	done()
})

for (const tempo of ['1', '5'] as const)
	test(`at ${tempo}× a new reading slides the fill for the moderate spring and lands on it`, async ({
		page,
	}) => {
		const done = await open(page, 'changing', { tempo })
		const root = meter(page, 'Battery')
		const spring = tokenMs('moderateSpringDuration', tempo)
		const fill = part(root, 'indicator')
		expect(await css(fill, 'transition-property')).toBe('transform')
		expect(await css(fill, 'transition-duration')).toBe(`${spring / 1000}s`)
		await fill.evaluate((node) => {
			const w = window as unknown as { __run?: number; __end?: number }
			node.addEventListener(
				'transitionrun',
				() => (w.__run = performance.now()),
			)
			node.addEventListener(
				'transitionend',
				() => (w.__end = performance.now()),
			)
		})
		await page.getByRole('button', { name: 'Charge' }).click()
		await expect(root).toHaveAttribute('aria-valuenow', '90')
		await page.waitForFunction(
			() => (window as unknown as { __end?: number }).__end !== undefined,
		)
		const took = await page.evaluate(() => {
			const w = window as unknown as { __run: number; __end: number }
			return w.__end - w.__run
		})
		// No shorter than the token (less a frame), no longer than it plus a
		// few frames of a busy test runner.
		expect(took).toBeGreaterThan(spring - 20)
		expect(took).toBeLessThan(spring + 250)
		await expect.poll(() => share(root)).toBe(90)
		done()
	})

test('reduced motion moves the fill at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const done = await open(page, 'changing')
	const root = meter(page, 'Battery')
	expect(await css(part(root, 'indicator'), 'transition-property')).toBe('none')
	await page.getByRole('button', { name: 'Charge' }).click()
	expect(await share(root)).toBe(90)
	done()
})

test('native attributes, class and style land on the root', async ({
	page,
}) => {
	const done = await open(page, 'native-props')
	const root = page.getByTestId('native')
	await expect(root).toHaveAttribute('role', 'meter')
	await expect(root).toHaveAttribute('id', 'native-meter')
	await expect(root).toHaveClass(/app-meter/)
	expect((await box(root)).width).toBe(240)
	done()
})

test('composed from the layers: the same meter, value and fill as the pre-bound one', async ({
	page,
}) => {
	const done = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed storage', 'Pre-bound storage']) {
		const root = meter(page, name)
		await expect(root).toHaveAttribute('aria-valuenow', '68')
		await expect(part(root, 'value')).toHaveText('68%')
		await expect.poll(() => share(root)).toBe(68)
		expect((await box(part(root, 'track'))).height).toBe(6)
	}
	done()
})

test('an unmounted meter leaves nothing behind', async ({ page }) => {
	const done = await open(page, 'changing')
	await skipOnDevServer(page)
	await page.getByRole('button', { name: 'Charge' }).click()
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot="meter"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="meter"]'))
		.toBe(0)
	done()
})
