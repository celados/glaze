import { expect, test, type Locator, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

import { collectErrors, openStory } from './story'

// A pending button shows FF's loading state: it stays where it was at the same
// width, its whole content (label, glyphs, a row's keycaps and count chip)
// faded in place and the spinner (`::after`) turning in its place in the
// variant's text color. Nothing about it may disappear: the spinner is drawn
// from CSS alone, so a page whose Content-Security-Policy blocks image
// resources still shows it, and forced colors draw it in CanvasText over a
// Canvas surface with the label still hidden.
const look = (button: Locator) =>
	button.evaluate((el) => {
		const after = getComputedStyle(el, '::after')
		const rect = el.getBoundingClientRect()
		return {
			busy: el.getAttribute('aria-busy'),
			width: Math.round(rect.width * 100) / 100,
			visible: rect.width > 0 && rect.height > 0,
			color: getComputedStyle(el).color,
			spinner: after.content !== 'none' && after.content !== 'normal',
			spinnerInk: after.borderTopColor,
		}
	})

const transparent = 'rgba(0, 0, 0, 0)'
const keys = ['primary', 'ghost', 'secondary', 'icon', 'keycaps', 'count']
// Buttons whose content is text: at rest, ink shows beside the spinner box.
const labelled = new Set(['primary', 'ghost', 'secondary', 'keycaps', 'count'])

/**
 * Holds every spinner at half a lap, where FF's arcs are longest, so a
 * screenshot sees the same drawing every run. Only the `::after` animations:
 * the label's color transition has already finished.
 */
const holdSpinners = (page: Page) =>
	page.evaluate(() => {
		for (const animation of document.getAnimations()) {
			const effect = animation.effect as KeyframeEffect | null
			if (effect?.pseudoElement !== '::after') continue
			animation.pause()
			animation.currentTime =
				Number(effect.getComputedTiming().duration ?? 0) / 2
		}
	})

/**
 * Ink inside the button: pixels that differ from its surface (sampled just
 * inside its start edge, mid-height). `spinner` counts them in the centered
 * icon box where the spinner turns; `content` counts them in the rest of the
 * surface, clear of the ring and rounded corners.
 */
async function ink(button: Locator) {
	const png = PNG.sync.read(await button.screenshot({ scale: 'css' }))
	const at = (x: number, y: number) => {
		const i = (y * png.width + x) * 4
		return [png.data[i]!, png.data[i + 1]!, png.data[i + 2]!]
	}
	const surface = at(6, Math.floor(png.height / 2))
	const inked = (x: number, y: number) =>
		at(x, y).some((value, c) => Math.abs(value - surface[c]!) > 40)
	const cx = png.width / 2
	const cy = png.height / 2
	let spinner = 0
	let content = 0
	for (let y = 3; y < png.height - 3; y++)
		for (let x = 3; x < png.width - 3; x++) {
			const inBox = Math.abs(x + 0.5 - cx) <= 9 && Math.abs(y + 0.5 - cy) <= 9
			if (inBox) spinner += Number(inked(x, y))
			else if (x >= 12 && x < png.width - 12) content += Number(inked(x, y))
		}
	return { spinner, content }
}

type Mode = 'plain' | 'csp' | 'forced'

for (const mode of ['plain', 'csp', 'forced'] as const satisfies Mode[])
	for (const theme of ['light', 'dark'])
		test(`a pending UI SDK Button keeps its place and width and draws the spinner until it settles (${mode}, ${theme})`, async ({
			page,
		}) => {
			// A CSP page logs each resource it blocks (Storybook's own included),
			// and the rewritten response's dev sockets (Vite, Storybook) are refused.
			const errors = collectErrors(
				page,
				mode === 'csp' ? [/Content Security Policy/, /WebSocket/] : [],
			)
			if (mode === 'csp')
				await page.route('**/iframe.html*', async (route) => {
					const response = await route.fetch()
					await route.fulfill({
						response,
						headers: {
							...response.headers(),
							'content-security-policy': "img-src 'self'",
						},
					})
				})
			if (mode === 'forced') await page.emulateMedia({ forcedColors: 'active' })
			await openStory(page, 'fluid-button--pending', { theme })
			if (mode === 'csp')
				// The policy is live: a `data:` image is refused.
				expect(
					await page.evaluate(
						() =>
							new Promise<boolean>((resolve) => {
								const image = new Image()
								image.onload = () => resolve(false)
								image.onerror = () => resolve(true)
								image.src =
									"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
							}),
					),
				).toBe(true)

			const buttons = keys.map((key) => page.locator(`[data-key="${key}"]`))
			const rest = await Promise.all(buttons.map(look))
			for (const [index, state] of rest.entries()) {
				expect(state.busy).toBeNull()
				expect(state.spinner).toBe(false)
				expect(state.color).not.toBe(transparent)
				// The pixel check can see a label: there is ink beside the box.
				if (labelled.has(keys[index]!))
					expect((await ink(buttons[index]!)).content).toBeGreaterThan(0)
			}

			for (const button of buttons) await button.click()
			await page.mouse.move(0, 0)
			for (const [index, button] of buttons.entries()) {
				await expect(button).toHaveAttribute('aria-busy', 'true')
				// The label fades over the 80ms color transition.
				await expect
					.poll(async () => (await look(button)).color)
					.toBe(transparent)
				const busy = await look(button)
				expect(busy.visible).toBe(true)
				expect(busy.width).toBe(rest[index]!.width)
				expect(busy.spinner).toBe(true)
				if (mode !== 'forced') expect(busy.spinnerInk).toBe(rest[index]!.color)
				await expect(button).toBeVisible()
			}
			await holdSpinners(page)
			for (const [index, button] of buttons.entries()) {
				const painted = await ink(button)
				// The spinner is painted, in a color apart from the surface…
				expect(painted.spinner, keys[index]).toBeGreaterThan(12)
				// …and nothing else is: label, glyphs, keycaps and chip are faded.
				expect(painted.content, keys[index]).toBe(0)
			}

			await page.locator('[data-key="settle"]').click()
			for (const [index, button] of buttons.entries()) {
				await expect(button).not.toHaveAttribute('aria-busy', 'true')
				await expect
					.poll(async () => (await look(button)).color)
					.toBe(rest[index]!.color)
				const settled = await look(button)
				expect(settled.spinner).toBe(false)
				expect(settled.width).toBe(rest[index]!.width)
			}
			// The refused socket also rejects as an uncaught page error.
			expect(
				errors.filter((error) => mode !== 'csp' || !/WebSocket/.test(error)),
			).toEqual([])
		})

test('a native button under aria-busy draws the same loading state', async ({
	page,
}) => {
	await openStory(page, 'fluid-button--held-states')
	const busy = page.locator('[data-key="busy"]')
	const state = await look(busy)
	expect(state.spinner).toBe(true)
	expect(state.color).toBe(transparent)
	await holdSpinners(page)
	const painted = await ink(busy)
	expect(painted.spinner).toBeGreaterThan(12)
	expect(painted.content).toBe(0)
})

for (const forcedColors of ['none', 'active'] as const)
	test(`what a busy button() holds gives way to the spinner, and only there (forced colors ${forcedColors})`, async ({
		page,
	}) => {
		await page.emulateMedia({ forcedColors })
		await openStory(page, 'fluid-button--busy-children')
		const opacity = (key: string) =>
			page
				.locator(`[data-key="${key}"] > *`)
				.evaluateAll((nodes) =>
					nodes.map((node) => getComputedStyle(node).opacity),
				)
		// A child with an opacity of its own is hidden all the same.
		expect(await opacity('dimmed')).toEqual(['0'])
		await holdSpinners(page)
		const painted = await ink(page.locator('[data-key="dimmed"]'))
		expect(painted.spinner).toBeGreaterThan(12)
		expect(painted.content).toBe(0)
		// Content that is the busy state, and a busy region, keep theirs.
		expect(await opacity('busy-content')).toEqual(['0.6'])
		expect(await opacity('region')).toEqual(['0.6', '1'])
		expect(
			(await ink(page.locator('[data-key="region"] button'))).content,
		).toBeGreaterThan(0)
	})

test('<Button loading> hides its own parts without reset.css', async ({
	page,
}) => {
	await openStory(page, 'fluid-button--busy-children')
	const button = page.locator('[data-key="own-parts"]')
	const removed = await page.evaluate(() => {
		let count = 0
		for (const sheet of document.styleSheets)
			for (let i = sheet.cssRules.length - 1; i >= 0; i--)
				if (sheet.cssRules[i]?.cssText.includes('revert-layer')) {
					sheet.deleteRule(i)
					count++
				}
		return count
	})
	expect(removed).toBe(1)
	await holdSpinners(page)
	const painted = await ink(button)
	expect(painted.spinner).toBeGreaterThan(12)
	expect(painted.content).toBe(0)
})
