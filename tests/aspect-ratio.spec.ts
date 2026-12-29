import { expect, test } from '@playwright/test'

import { storyUrl } from './storybook/story'

// The app-facing contract of the `aspectRatio()` style function: the computed
// aspect-ratio and box size, fit, and the ratio morph.
const box = (locator: import('@playwright/test').Locator) =>
	locator.evaluate((el) => {
		const rect = el.getBoundingClientRect()
		return {
			ratio: getComputedStyle(el).aspectRatio,
			width: rect.width,
			height: rect.height,
		}
	})

test.describe('aspectRatio()', () => {
	test('frames take the requested ratio at the container width', async ({
		page,
	}) => {
		await page.goto(storyUrl('components-aspect-ratio--ratios'))
		for (const [id, ratio] of [
			['16-9', 16 / 9],
			['1-1', 1],
			['4-3', 4 / 3],
		] as const) {
			const frame = page.getByTestId(`aspect-ratio-${id}`)
			// A cold dev server can attach the StyleX sheet after first paint.
			await expect(frame).toHaveCSS('overflow', 'hidden')
			// Until the sheet lands the frame has no height: settle, then assert.
			await expect
				.poll(async () => {
					const { width, height } = await box(frame)
					return height > 0 ? width / height : 0
				})
				.toBeCloseTo(ratio, 2)
			const size = await box(frame)
			expect(size.width).toBeGreaterThan(100)
			expect(Number.parseFloat(size.ratio)).toBeCloseTo(ratio, 3)
			await expect(frame).toHaveCSS('overflow', 'hidden')
		}
	})

	test('the fill layer covers or contains the media', async ({ page }) => {
		await page.goto(storyUrl('components-aspect-ratio--fit'))
		for (const fit of ['cover', 'contain']) {
			const image = page.getByTestId(`aspect-ratio-${fit}`).locator('img')
			await expect(image).toHaveCSS('object-fit', fit)
			await expect(image).toHaveCSS('position', 'absolute')
			const frame = await box(page.getByTestId(`aspect-ratio-${fit}`))
			const layer = await box(image)
			expect(layer.width).toBeCloseTo(frame.width, 1)
			expect(layer.height).toBeCloseTo(frame.height, 1)
		}
	})

	test('the Playground follows its args', async ({ page }) => {
		await page.goto(
			storyUrl(
				'components-aspect-ratio--playground',
				{},
				{ ratio: '9-16', fit: 'contain' },
			),
		)
		const frame = page.getByTestId('aspect-ratio-frame')
		const size = await box(frame)
		expect(size.width / size.height).toBeCloseTo(9 / 16, 2)
		await expect(frame.locator('img')).toHaveCSS('object-fit', 'contain')
	})

	test('a ratio change glides to the new shape, then settles', async ({
		page,
	}) => {
		await page.goto(storyUrl('components-aspect-ratio--default'))
		const frame = page.getByTestId('aspect-ratio-live')
		await expect(frame).toHaveCSS('aspect-ratio', /1\.77/)
		const before = (await box(frame)).height
		await page.getByRole('button', { name: '1 / 1' }).click()
		// Mid-glide the height is between the two shapes' heights.
		const samples = await frame.evaluate(
			(el) =>
				new Promise<number[]>((resolve) => {
					const heights: number[] = []
					const tick = () => {
						heights.push(el.getBoundingClientRect().height)
						if (heights.length < 40) requestAnimationFrame(tick)
						else resolve(heights)
					}
					tick()
				}),
		)
		const width = (await box(frame)).width
		expect(before).toBeCloseTo(width / (16 / 9), 0)
		expect(samples.some((h) => h > before + 2 && h < width - 2)).toBe(true)
		await expect
			.poll(async () => (await box(frame)).height)
			.toBeCloseTo(width, 0)
		await expect(frame).toHaveCSS('aspect-ratio', '1 / 1')
		// The glide leaves no inline aspect-ratio behind.
		expect(await frame.evaluate((el) => el.style.aspectRatio)).toBe('')
	})

	test('reduced motion snaps to the new ratio', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		await page.goto(storyUrl('components-aspect-ratio--default'))
		const frame = page.getByTestId('aspect-ratio-live')
		await page.getByRole('button', { name: '1 / 1' }).click()
		const size = await frame.evaluate(async (el) => {
			await new Promise((resolve) => requestAnimationFrame(resolve))
			const rect = el.getBoundingClientRect()
			return { width: rect.width, height: rect.height }
		})
		expect(size.height).toBeCloseTo(size.width, 0)
		expect(await frame.evaluate((el) => el.style.aspectRatio)).toBe('')
	})
})
