import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

test.describe('Reveal landing (#352)', () => {
	test('a position: fixed descendant in the hero stays pinned to the viewport on scroll while later sections still leave', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await page.setViewportSize({ width: 960, height: 640 })
		await openStory(page, 'fluid-reveal--fixed-in-hero')

		const rail = page.getByTestId('reveal-fixed-rail')
		const laterSection = page.getByTestId('reveal-later-section')
		await expect(rail).toBeVisible()

		// Wait for on-load document-timeline animations (`reveal-preset`) to finish.
		await page.evaluate(() =>
			Promise.all(
				document
					.getAnimations()
					.filter((a) => a.timeline === document.timeline)
					.map((a) => a.finished),
			),
		)

		const beforeY = await rail.evaluate((el) => el.getBoundingClientRect().y)
		// Centered vertically at top: 50% with translateY(-50%) in a 640px viewport.
		expect(beforeY).toBeGreaterThan(200)
		expect(beforeY).toBeLessThan(350)

		// Scroll until the second section is mid-exit (bottom near top of viewport, inside 8px–60px leave range).
		await laterSection.evaluate((el) => {
			const rect = el.getBoundingClientRect()
			window.scrollBy(0, rect.bottom - 34)
		})
		await page.evaluate(
			() =>
				new Promise<void>((r) =>
					requestAnimationFrame(() => requestAnimationFrame(() => r())),
				),
		)

		const midExit = await laterSection.evaluate((el) => {
			const cs = getComputedStyle(el)
			return { opacity: Number(cs.opacity), transform: cs.transform }
		})
		expect(midExit.opacity).toBeLessThan(0.95)
		expect(midExit.opacity).toBeGreaterThan(0.05)
		expect(midExit.transform).not.toBe('none')

		// Scroll well past the hero to the bottom sections.
		await page.evaluate(() => window.scrollTo(0, 1400))
		await page.evaluate(
			() =>
				new Promise<void>((r) =>
					requestAnimationFrame(() => requestAnimationFrame(() => r())),
				),
		)

		const after = await rail.evaluate((el) => {
			const cs = getComputedStyle(el)
			return {
				y: el.getBoundingClientRect().y,
				opacity: Number(cs.opacity),
			}
		})
		expect(Math.abs(after.y - beforeY)).toBeLessThan(1.5)
		expect(after.opacity).toBe(1)
		expect(errors).toEqual([])
	})

	test.describe('reduced motion', () => {
		test.use({ reducedMotion: 'reduce' })

		test('later sections drop scroll leave under reduced motion', async ({
			page,
		}) => {
			const errors = collectErrors(page)
			await page.setViewportSize({ width: 960, height: 640 })
			await openStory(page, 'fluid-reveal--fixed-in-hero')

			const laterSection = page.getByTestId('reveal-later-section')
			await page.evaluate(() =>
				Promise.all(
					document
						.getAnimations()
						.filter((a) => a.timeline === document.timeline)
						.map((a) => a.finished),
				),
			)

			await laterSection.evaluate((el) => {
				const rect = el.getBoundingClientRect()
				window.scrollBy(0, rect.bottom - 34)
			})
			await page.evaluate(
				() =>
					new Promise<void>((r) =>
						requestAnimationFrame(() => requestAnimationFrame(() => r())),
					),
			)

			const style = await laterSection.evaluate((el) => {
				const cs = getComputedStyle(el)
				return { opacity: Number(cs.opacity), transform: cs.transform }
			})
			expect(style.opacity).toBe(1)
			expect(style.transform).toBe('none')
			expect(errors).toEqual([])
		})
	})
})
