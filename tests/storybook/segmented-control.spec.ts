import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// SegmentedControl on UI SDK
// (docs/ui-sdk-migration/components/segmented-control.md): the track, the
// pill that slides to the checked item, forms and Glaze's layering. Keyboard,
// focus and ARIA are the conformance contract
// (tests/conformance/segmented-control.contract.ts).

const story = (name: string) => `fluid-segmented-control--${name}`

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

/** A generated motion token's milliseconds (src/styles/tokens.stylex.ts). */
function generatedMs(key: string) {
	const source = readFileSync(
		new URL('../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const value = new RegExp(`\\b${key}: '(\\d+)ms'`).exec(source)?.[1]
	if (!value) throw new Error(`motion.${key} not found in tokens.stylex.ts`)
	return Number(value)
}

const pill = (page: Page, control = page.locator('body')) =>
	control.locator('[data-slot="segmented-control-indicator"]').first()

/** Whether the pill covers the item, to the pixel. */
const pillOn = (page: Page, name: string) =>
	page.evaluate((name) => {
		const item = [
			...document.querySelectorAll('[data-slot="segmented-control-item"]'),
			// Each label renders twice: the hidden semibold copy and the text.
		].find((n) => n.textContent === `${name}${name}`)!
		const pill = item.parentElement!.querySelector(
			'[data-slot="segmented-control-indicator"]',
		)!
		const a = item.getBoundingClientRect()
		const b = pill.getBoundingClientRect()
		return (
			Math.abs(a.left - b.left) < 1 &&
			Math.abs(a.width - b.width) < 1 &&
			Math.abs(a.top - b.top) < 1
		)
	}, name)

test.describe('SegmentedControl', () => {
	test('the pill sits under the checked item and slides to a new choice', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		await expect.poll(() => pillOn(page, 'Week')).toBe(true)
		await page.getByRole('radio', { name: 'Month' }).click()
		await expect(page.locator('[data-readout="value"]')).toHaveText('month')
		await expect.poll(() => pillOn(page, 'Month')).toBe(true)
		const label = (name: string) =>
			page
				.getByRole('radio', { name })
				.locator('span:not([aria-hidden]) > span:not([aria-hidden])')
				.evaluate((n) => getComputedStyle(n.parentElement!).color)
		expect(await label('Month')).not.toBe(await label('Day'))
		done()
	})

	test('the pill travels on the moderate spring token, and not under reduced motion', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const travel = `${generatedMs('moderateSpringDuration') / 1000}s`
		const timing = await pill(page).evaluate((n) => {
			const style = getComputedStyle(n)
			return [style.transitionProperty, style.transitionDuration]
		})
		expect(timing).toEqual([
			'left, top, width, height',
			[travel, travel, travel, travel].join(', '),
		])
		await page.emulateMedia({ reducedMotion: 'reduce' })
		expect(
			await pill(page).evaluate((n) => getComputedStyle(n).transitionProperty),
		).toBe('none')
		done()
	})

	test('a vertical control stacks its items and the pill follows', async ({
		page,
	}) => {
		const done = await open(page, 'vertical')
		const compact = (await page
			.getByRole('radio', { name: 'Compact' })
			.boundingBox())!
		const comfortable = (await page
			.getByRole('radio', { name: 'Comfortable' })
			.boundingBox())!
		expect(comfortable.y).toBeGreaterThan(compact.y + compact.height - 1)
		await expect.poll(() => pillOn(page, 'Comfortable')).toBe(true)
		done()
	})

	test('disabled items and controls are dimmed', async ({ page }) => {
		const done = await open(page, 'disabled')
		const opacity = (name: string) =>
			page
				.getByRole('radio', { name })
				.evaluate((n) => getComputedStyle(n).opacity)
		expect(await opacity('Team')).toBe('0.5')
		expect(await opacity('Free')).toBe('1')
		expect(
			await page
				.getByRole('radiogroup', { name: 'Locked' })
				.evaluate((n) => getComputedStyle(n).opacity),
		).toBe('0.5')
		done()
	})

	test('a form submits the checked value; Reset restores it', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		await page.getByRole('radio', { name: 'Imperial' }).click()
		await page.getByRole('button', { name: 'Save units' }).click()
		await expect(page.locator('[data-readout="submitted"]')).toHaveText(
			'units=imperial',
		)
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(page.getByRole('radio', { name: 'Metric' })).toBeChecked()
		await expect.poll(() => pillOn(page, 'Metric')).toBe(true)
		done()
	})

	test('a controller checks an item from outside; the pill follows', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Show board' }).click()
		await expect(page.locator('[data-readout="value"]')).toHaveText('board')
		await expect.poll(() => pillOn(page, 'Board')).toBe(true)
		done()
	})

	test('composed from the layers: the same roles, names, checked states and pill as the pre-bound control', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const control = page.getByRole('radiogroup', { name })
			await control.getByRole('radio', { name: 'Day' }).click()
			await page.keyboard.press('ArrowRight')
			const week = control.getByRole('radio', { name: 'Week' })
			await expect(week).toBeFocused()
			await expect(week).toBeChecked()
			await expect
				.poll(async () => {
					const a = (await week.boundingBox())!
					const b = (await pill(page, control).boundingBox())!
					return Math.round(a.x - b.x)
				})
				.toBe(0)
		}
		done()
	})

	test('unmounting leaves no segmented control alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		await page.getByRole('radio', { name: 'Day' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="segmented-control"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="segmented-control"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="segmented-control"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="segmented-control"]'))
			.toBe(0)
		done()
	})

	test('overflow="wrap" fits inside narrow containers and wraps multi-line labels with the pill following', async ({
		page,
	}) => {
		const done = await open(page, 'narrow')

		const compactBox = (await page
			.locator('[data-case="wrap-compact"]')
			.boundingBox())!
		const compactControl = page.getByRole('radiogroup', { name: 'Scenario' })
		const compactRect = (await compactControl.boundingBox())!
		expect(compactRect.width).toBeLessThanOrEqual(compactBox.width + 0.5)

		const longBox = (await page
			.locator('[data-case="wrap-long"]')
			.boundingBox())!
		const longControl = page.getByRole('radiogroup', {
			name: 'Delivery window',
		})
		const longRect = (await longControl.boundingBox())!
		expect(longRect.width).toBeLessThanOrEqual(longBox.width + 0.5)
		// Wrapped two-word labels grow taller than single-line segmentItem (28px).
		const overnight = longControl.getByRole('radio', {
			name: 'Overnight freight',
		})
		expect((await overnight.boundingBox())!.height).toBeGreaterThan(32)
		await overnight.click()
		await expect(overnight).toBeChecked()
		await expect.poll(() => pillOn(page, 'Overnight freight')).toBe(true)

		done()
	})

	test('overflow="scroll" keeps single-line items scrollable without a native scrollbar and tracks the pill', async ({
		page,
	}) => {
		const done = await open(page, 'narrow')

		const scrollBox = (await page
			.locator('[data-case="scroll"]')
			.boundingBox())!
		const control = page.getByRole('radiogroup', { name: 'Region' })
		const rect = (await control.boundingBox())!
		expect(rect.width).toBeLessThanOrEqual(scrollBox.width + 0.5)

		const scrollMetrics = await control.evaluate((el) => {
			const cs = getComputedStyle(el)
			return {
				overflowX: cs.overflowX,
				scrollbarWidth: cs.scrollbarWidth,
				scrolls: el.scrollWidth > el.clientWidth,
				maskImage: cs.maskImage,
				animationTimeline: cs.animationTimeline,
			}
		})
		expect(scrollMetrics.overflowX).toBe('auto')
		expect(scrollMetrics.scrollbarWidth).toBe('none')
		expect(scrollMetrics.scrolls).toBe(true)
		expect(scrollMetrics.maskImage).toContain('linear-gradient')
		expect(scrollMetrics.animationTimeline).toContain('scroll(self inline)')

		const last = control.getByRole('radio', { name: 'AP Northeast' })
		await last.scrollIntoViewIfNeeded()
		await last.click()
		await expect(last).toBeChecked()
		await expect.poll(() => pillOn(page, 'AP Northeast')).toBe(true)

		done()
	})
})
