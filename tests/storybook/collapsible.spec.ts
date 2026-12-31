import { expect, test, type Locator, type Page } from '@playwright/test'

import { motionTokens } from '../../src/motion/fluid/motion-tokens'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory, switchStory } from './story'

// Collapsible on UI SDK (docs/ui-sdk-migration/components/collapsible.md): the
// look, the height motion and Glaze's layering. Keyboard, focus and ARIA are
// the conformance contract (tests/conformance/collapsible.contract.ts).
// Everything reads what a user or assistive technology observes (role, ARIA,
// focus, computed style, geometry) or UI SDK's documented attributes
// (data-slot, data-open, data-starting-style, data-ending-style).

const story = (name: string) => `fluid-collapsible--${name}`
const panelSelector = '[data-slot="collapsible-panel"]'
// The stock tiers (src/motion/fluid/springs.ts `fluidSpring`, which this spec
// cannot import: it reads the StyleX token module) through the generator.
const tokens = motionTokens({
	fast: { duration: 0.08, bounce: 0, exit: { duration: 0.06 } },
	moderate: { duration: 0.16, bounce: 0, exit: { duration: 0.12 } },
	slow: { duration: 0.24, bounce: 0.12, exit: { duration: 0.16 } },
})
// The frame-shape tests run at the 5× `tempo` (every tier slowed through the
// motion tokens), so a 60ms exit paints many frames at any refresh rate.
const slow = { tempo: '5' }
// FF's 120ms tint fade-in, a ratio of the moderate tier's time (no token names
// it; src/styles/collapsible.stylex.ts `tintIn`); out on the moderate exit.
const tintIn = `${(Number.parseFloat(tokens.moderateDuration) * 3) / 4 / 1000}s`
const tintOut = `${Number(tokens.moderateExit)}s`

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
async function open(
	page: Page,
	name: string,
	globals: Record<string, string> = {},
) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name), globals)
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const css = (target: Locator, property: string, pseudo?: string) =>
	target.evaluate(
		(node, [name, pseudo]) =>
			getComputedStyle(node, pseudo ?? null).getPropertyValue(name!),
		[property, pseudo] as const,
	)

/** Whether a fill layer (a pseudo-element) is drawn and fully shown. */
const layer = (target: Locator, pseudo: '::before' | '::after') =>
	target.evaluate((node, pseudo) => {
		const style = getComputedStyle(node, pseudo)
		return style.content !== 'none' && style.opacity === '1'
	}, pseudo)

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)

const settle = (page: Page) => waitSettled(page, panelSelector)

type HeightFrame = {
	t: number
	present: boolean
	height: number
	opacity: number
	starting: boolean
	ending: boolean
	/** The panel's computed `transition-duration`. */
	duration: string
}

/**
 * Samples the panel every animation frame: its rendered height, opacity and UI
 * SDK's motion attributes. Re-queries by selector, holds no node.
 */
async function startHeights(page: Page) {
	await page.evaluate((selector) => {
		const w = window as unknown as {
			__heights: HeightFrame[]
			__heightsRun: number
		}
		const run = (w.__heightsRun = (w.__heightsRun ?? 0) + 1)
		w.__heights = []
		const tick = () => {
			if (w.__heightsRun !== run) return
			const el = document.querySelector<HTMLElement>(selector)
			const shown = !!el && !el.hidden && el.isConnected
			const style = shown ? getComputedStyle(el!) : null
			w.__heights.push({
				t: performance.now(),
				present: shown,
				height: shown ? el!.getBoundingClientRect().height : 0,
				opacity: style ? Number(style.opacity) : 0,
				starting: !!el?.hasAttribute('data-starting-style'),
				ending: !!el?.hasAttribute('data-ending-style'),
				duration: style?.transitionDuration ?? '',
			})
			requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	}, panelSelector)
}

async function stopHeights(page: Page): Promise<HeightFrame[]> {
	return page.evaluate(() => {
		const w = window as unknown as {
			__heights: HeightFrame[]
			__heightsRun: number
		}
		w.__heightsRun++
		return w.__heights
	})
}

/** Polls every frame until the panel is mid-height in that phase. */
async function waitMidHeight(page: Page, phase: 'enter' | 'exit') {
	await page.waitForFunction(
		({ selector, phase }) => {
			const el = document.querySelector<HTMLElement>(selector)
			if (!el || el.hasAttribute('data-ending-style') !== (phase === 'exit'))
				return false
			const inner = el.firstElementChild as HTMLElement | null
			const full = inner?.getBoundingClientRect().height ?? 0
			const height = el.getBoundingClientRect().height
			return full > 0 && height > full * 0.3 && height < full * 0.7
		},
		{ selector: panelSelector, phase },
		{ polling: 'raf' },
	)
}

const full = (page: Page) =>
	page
		.locator(`${panelSelector} > div`)
		.evaluate((inner) => inner.getBoundingClientRect().height)

test.describe('Collapsible', () => {
	test('FF disclosure: a row as wide as its label, muted; a press opens the panel, lights the row and turns the chevron', async ({
		page,
	}) => {
		const done = await open(page, 'closed')
		const trigger = page.getByRole('button', { name: 'Advanced settings' })
		const label = trigger.locator('span')
		const chevron = trigger.locator('svg')
		await expect(page.locator(panelSelector)).toHaveCount(0)
		// The row hugs its label: 12px inline padding, the chevron 10px after it.
		const row = (await trigger.boundingBox())!
		const text = (await label.boundingBox())!
		const glyph = (await chevron.boundingBox())!
		expect(Math.round(text.x - row.x)).toBe(12)
		expect(Math.round(glyph.x - (text.x + text.width))).toBe(10)
		expect(Math.round(row.x + row.width - (glyph.x + glyph.width))).toBe(12)
		expect(glyph.width).toBe(16)
		const muted = await css(label, 'color')
		expect(await css(chevron, 'rotate')).toBe('0deg')
		await trigger.click()
		await expect(trigger).toHaveAttribute('aria-expanded', 'true')
		await expect(
			page.getByText('Requests retry twice before they fail.'),
		).toBeVisible()
		await page.mouse.move(600, 600)
		await expect.poll(() => css(label, 'color')).not.toBe(muted)
		await expect.poll(() => css(chevron, 'rotate')).toBe('90deg')
		expect(await css(chevron, 'stroke-width')).toBe('2px')
		// The panel spans the root; the padded box keeps FF's insets.
		const inner = page.locator(`${panelSelector} > div`)
		expect(await css(inner, 'padding-top')).toBe('4px')
		expect(await css(inner, 'padding-inline-start')).toBe('12px')
		expect(await css(inner, 'padding-bottom')).toBe('12px')
		await expect(readout(page, 'complete')).toHaveText('opened')
		done()
	})

	test('flush: removes horizontal padding from both the trigger and the panel body while default keeps it', async ({
		page,
	}) => {
		const done = await open(page, 'flush')
		const guide = page.getByTestId('flush-guide')
		const flushTrigger = page.getByRole('button', { name: 'Flush details' })
		const defaultTrigger = page.getByRole('button', { name: 'Default details' })
		const flushPanelInner = page.locator(
			`#${await flushTrigger.getAttribute('aria-controls')} > div`,
		)
		const defaultPanelInner = page.locator(
			`#${await defaultTrigger.getAttribute('aria-controls')} > div`,
		)
		await expect(flushPanelInner).toBeVisible()
		await expect(defaultPanelInner).toBeVisible()

		// Flush drops inline padding on both trigger and panel body, keeping block padding.
		expect(await css(flushTrigger, 'padding-inline-start')).toBe('0px')
		expect(await css(flushTrigger, 'padding-inline-end')).toBe('0px')
		expect(await css(flushTrigger, 'padding-block-start')).toBe('8px')
		expect(await css(flushTrigger, 'padding-block-end')).toBe('8px')
		expect(await css(flushPanelInner, 'padding-inline-start')).toBe('0px')
		expect(await css(flushPanelInner, 'padding-inline-end')).toBe('0px')
		expect(await css(flushPanelInner, 'padding-top')).toBe('4px')
		expect(await css(flushPanelInner, 'padding-bottom')).toBe('12px')

		// Flush trigger label and panel line align with surrounding copy.
		const guideBox = (await guide.boundingBox())!
		const triggerLabelBox = (await flushTrigger.locator('span').boundingBox())!
		const panelLineBox = (await flushPanelInner
			.locator('p')
			.first()
			.boundingBox())!
		expect(Math.abs(triggerLabelBox.x - guideBox.x)).toBeLessThanOrEqual(1)
		expect(Math.abs(panelLineBox.x - guideBox.x)).toBeLessThanOrEqual(1)

		// Default stays padded horizontally on both trigger and panel body.
		expect(await css(defaultTrigger, 'padding-inline-start')).toBe('12px')
		expect(await css(defaultTrigger, 'padding-inline-end')).toBe('12px')
		expect(await css(defaultPanelInner, 'padding-inline-start')).toBe('12px')
		expect(await css(defaultPanelInner, 'padding-inline-end')).toBe('12px')
		done()
	})

	test('motion: the height grows from 0 on the spring with the opacity on a shorter time, and the exit plays to 0 before the panel leaves', async ({
		page,
	}) => {
		const done = await open(page, 'closed', slow)
		const trigger = page.getByRole('button', { name: 'Advanced settings' })
		// First use pays module and style costs.
		await trigger.click()
		await settle(page)
		await trigger.click()
		await waitGone(page, panelSelector)
		await startHeights(page)
		await trigger.click()
		await settle(page)
		const target = await full(page)
		const durations = await page.locator(panelSelector).evaluate((node) => {
			const style = getComputedStyle(node)
			const names = style.transitionProperty.split(', ')
			const times = style.transitionDuration.split(', ').map(parseFloat)
			return Object.fromEntries(names.map((name, i) => [name, times[i]]))
		})
		await trigger.click()
		await waitGone(page, panelSelector)
		const frames = await stopHeights(page)
		const shown = frames.filter((f) => f.present)
		const enter = shown.filter((f) => !f.ending)
		const exit = shown.filter((f) => f.ending)
		// The first painted frame is the starting pose: no height, transparent.
		expect(enter[0]!.starting).toBe(true)
		expect(enter[0]!.height).toBe(0)
		expect(enter[0]!.opacity).toBe(0)
		const growing = enter.filter((f) => f.height > 1 && f.height < target - 1)
		expect(growing.length).toBeGreaterThanOrEqual(4)
		for (let i = 1; i < enter.length; i++)
			expect(enter[i]!.height).toBeGreaterThanOrEqual(
				enter[i - 1]!.height - 0.5,
			)
		// The content fades in while the panel grows, on a shorter time than the
		// height's spring (the fast exit tween's against the fast spring's).
		expect(
			enter.filter(
				(f) => f.opacity > 0.05 && f.opacity < 0.95 && f.height < target - 1,
			).length,
		).toBeGreaterThanOrEqual(2)
		expect(durations.opacity).toBeLessThan(durations.height!)
		expect(Math.abs(enter.at(-1)!.height - target)).toBeLessThanOrEqual(1)
		// The exit: from the full height, only falling, to 0, every frame painted.
		expect(Math.abs(exit[0]!.height - target)).toBeLessThanOrEqual(1)
		const falling = exit.filter((f) => f.height > 1 && f.height < target - 1)
		expect(falling.length).toBeGreaterThanOrEqual(4)
		for (let i = 1; i < exit.length; i++) {
			expect(exit[i]!.height).toBeLessThanOrEqual(exit[i - 1]!.height)
			expect(exit[i]!.opacity).toBeLessThanOrEqual(exit[i - 1]!.opacity)
		}
		expect(exit.at(-1)!.height).toBeLessThan(target * 0.05)
		expect(frames.at(-1)!.present).toBe(false)
		done()
	})

	test('motion: at 1× the exit lasts its token time before the panel leaves', async ({
		page,
	}) => {
		const done = await open(page, 'open')
		const trigger = page.getByRole('button', { name: 'Advanced settings' })
		await startHeights(page)
		await trigger.click()
		await waitGone(page, panelSelector)
		const frames = await stopHeights(page)
		const exit = frames.filter((f) => f.present && f.ending)
		const gone = frames.find((f) => !f.present && f.t > exit[0]!.t)!
		const exitMs = Number(tokens.fastExit) * 1000
		// Height and opacity both leave on the fast exit tween.
		const token = `${Number(tokens.fastExit)}s`
		for (const f of exit) expect(f.duration).toBe(`${token}, ${token}`)
		// From the first frame painted in the exit pose to the first without the
		// panel: the token time, within two frames either way (the frame the
		// transition starts on and UI SDK's unmount after transitionend) at the
		// refresh rate measured here.
		const gaps = frames
			.slice(1)
			.map((f, i) => f.t - frames[i]!.t)
			.sort((a, b) => a - b)
		const frame = gaps[Math.floor(gaps.length / 2)]!
		const measured = gone.t - exit[0]!.t
		expect(measured).toBeGreaterThanOrEqual(exitMs - frame)
		expect(measured).toBeLessThanOrEqual(exitMs + 2 * frame)
		expect(
			exit.some((f) => f.height > 1 && f.height < exit[0]!.height - 1),
		).toBe(true)
		done()
	})

	test('motion: closed mid-open, the exit takes over from the height reached and only falls', async ({
		page,
	}) => {
		const done = await open(page, 'closed', slow)
		const trigger = page.getByRole('button', { name: 'Advanced settings' })
		await startHeights(page)
		await trigger.click()
		await waitMidHeight(page, 'enter')
		await trigger.click()
		await waitGone(page, panelSelector)
		const frames = await stopHeights(page)
		const shown = frames.filter((f) => f.present)
		const firstExit = shown.findIndex((f) => f.ending)
		const reached = shown[firstExit - 1]!.height
		const exit = shown.slice(firstExit)
		expect(reached).toBeGreaterThan(0)
		expect(Math.abs(exit[0]!.height - reached)).toBeLessThanOrEqual(1)
		for (let i = 1; i < exit.length; i++)
			expect(exit[i]!.height).toBeLessThanOrEqual(exit[i - 1]!.height)
		expect(exit.filter((f) => f.height > 1).length).toBeGreaterThanOrEqual(3)
		expect(frames.at(-1)!.present).toBe(false)
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		done()
	})

	test('motion: reopened mid-close, the panel grows back from the height it had, never collapsing first', async ({
		page,
	}) => {
		const done = await open(page, 'open', slow)
		const trigger = page.getByRole('button', { name: 'Advanced settings' })
		const target = await full(page)
		await startHeights(page)
		await trigger.click()
		await waitMidHeight(page, 'exit')
		await trigger.click()
		await settle(page)
		const frames = await stopHeights(page)
		expect(frames.every((f) => f.present)).toBe(true)
		const lastExit = frames.findLastIndex((f) => f.ending)
		const reached = frames[lastExit]!.height
		const after = frames.slice(lastExit + 1)
		expect(reached).toBeGreaterThan(target * 0.2)
		for (const f of after) expect(f.height).toBeGreaterThanOrEqual(reached - 1)
		expect(Math.abs(after.at(-1)!.height - target)).toBeLessThanOrEqual(1)
		await expect(trigger).toHaveAttribute('aria-expanded', 'true')
		await expect(readout(page, 'complete')).toHaveText('opened')
		done()
	})

	test('motion: open on first paint, the panel is at its height with no enter', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await page.addInitScript(() => {
			const w = window as unknown as { __firstHeight?: number }
			new MutationObserver((_, observer) => {
				const el = document.querySelector<HTMLElement>(
					'[data-slot="collapsible-panel"]',
				)
				if (!el) return
				requestAnimationFrame(() => {
					w.__firstHeight = el.getBoundingClientRect().height
				})
				observer.disconnect()
			}).observe(document, { childList: true, subtree: true })
		})
		await openStory(page, story('open'))
		await expect
			.poll(() =>
				page.evaluate(
					() => (window as unknown as { __firstHeight?: number }).__firstHeight,
				),
			)
			.toBeGreaterThan(0)
		const first = await page.evaluate(
			() => (window as unknown as { __firstHeight: number }).__firstHeight,
		)
		expect(Math.abs(first - (await full(page)))).toBeLessThanOrEqual(1)
		expect(errors).toEqual([])
	})

	test('reduced motion: the panel fades without the height motion, and the chevron turns without travel', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const done = await open(page, 'closed', slow)
		const trigger = page.getByRole('button', { name: 'Advanced settings' })
		const chevron = trigger.locator('svg')
		await startHeights(page)
		await trigger.click()
		await settle(page)
		const target = await full(page)
		await trigger.click()
		await waitGone(page, panelSelector)
		const frames = await stopHeights(page)
		const shown = frames.filter((f) => f.present && !f.starting)
		// No frame between 0 and the full height: the height never moves.
		expect(shown.filter((f) => f.height > 1 && f.height < target - 1)).toEqual(
			[],
		)
		// The fade stays, in and out.
		expect(
			shown.filter((f) => !f.ending && f.opacity > 0.05 && f.opacity < 0.95)
				.length,
		).toBeGreaterThanOrEqual(2)
		expect(
			shown.filter((f) => f.ending && f.opacity > 0.05 && f.opacity < 0.95)
				.length,
		).toBeGreaterThanOrEqual(2)
		// It keeps its full height while it fades out, so the fade is seen.
		for (const f of shown.filter((f) => f.ending))
			expect(f.height).toBeGreaterThanOrEqual(target - 1)
		expect(await css(chevron, 'transition-property')).not.toContain('rotate')
		done()
	})

	test.describe('highlight', () => {
		test('a hovered row fills; trigger (the default) tints an open row while it is hovered', async ({
			page,
		}) => {
			const done = await open(page, 'open')
			const trigger = page.getByRole('button', { name: 'Advanced settings' })
			await page.mouse.move(600, 600)
			await expect.poll(() => layer(trigger, '::after')).toBe(false)
			await expect.poll(() => layer(trigger, '::before')).toBe(false)
			await trigger.hover()
			await expect.poll(() => layer(trigger, '::after')).toBe(true)
			await expect.poll(() => layer(trigger, '::before')).toBe(true)
			// The tint fades in on FF's 120ms (a ratio of moderateDuration).
			expect(await css(trigger, 'transition-duration', '::before')).toBe(tintIn)
			// Closed and hovered: the fill only; the tint left on the exit tween.
			await trigger.click()
			await expect.poll(() => layer(trigger, '::before')).toBe(false)
			expect(await css(trigger, 'transition-duration', '::before')).toBe(
				tintOut,
			)
			expect(await layer(trigger, '::after')).toBe(true)
			done()
		})

		test('item tints the row and its panel as one block while open', async ({
			page,
		}) => {
			const done = await open(page, 'item-highlight')
			const root = page.locator('[data-slot="collapsible"]')
			const trigger = page.getByRole('button', { name: 'Advanced settings' })
			await expect.poll(() => layer(root, '::before')).toBe(true)
			expect(await css(root, 'transition-duration', '::before')).toBe(tintIn)
			const tint = await root.evaluate((node) => {
				const box = node.getBoundingClientRect()
				return { width: box.width, height: box.height }
			})
			const panel = (await page.locator(panelSelector).boundingBox())!
			const row = (await trigger.boundingBox())!
			expect(tint.height).toBeGreaterThanOrEqual(row.height + panel.height - 1)
			await trigger.hover()
			expect(await layer(trigger, '::before')).toBe(false)
			await trigger.click()
			await expect.poll(() => layer(root, '::before')).toBe(false)
			expect(await css(root, 'transition-duration', '::before')).toBe(tintOut)
			done()
		})

		test('none keeps only the hover fill', async ({ page }) => {
			const done = await open(page, 'no-highlight')
			const root = page.locator('[data-slot="collapsible"]')
			const trigger = page.getByRole('button', { name: 'Advanced settings' })
			await trigger.hover()
			await expect.poll(() => layer(trigger, '::after')).toBe(true)
			expect(await layer(trigger, '::before')).toBe(false)
			expect(await layer(root, '::before')).toBe(false)
			done()
		})
	})

	test('keyboard focus rings the row', async ({ page }) => {
		const done = await open(page, 'closed')
		const trigger = page.getByRole('button', { name: 'Advanced settings' })
		expect(await css(trigger, 'box-shadow')).toBe('none')
		await page.keyboard.press('Tab')
		await expect(trigger).toBeFocused()
		await expect.poll(() => css(trigger, 'box-shadow')).not.toBe('none')
		done()
	})

	test.describe('in forced colors', () => {
		test.use({ forcedColors: 'active' })
		test('keyboard focus draws an outline ring, where the box-shadow ring is dropped', async ({
			page,
		}) => {
			const done = await open(page, 'closed')
			const trigger = page.getByRole('button', { name: 'Advanced settings' })
			expect(await css(trigger, 'outline-style')).toBe('none')
			await page.keyboard.press('Tab')
			await expect(trigger).toBeFocused()
			expect(await css(trigger, 'outline-style')).toBe('solid')
			expect(await css(trigger, 'outline-width')).toBe('2px')
			done()
		})
	})

	test('disabled: faded, still focusable, a press never opens it', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const trigger = page.getByRole('button', { name: 'Gift options' })
		expect(await css(trigger, 'opacity')).toBe('0.5')
		await expect(trigger).toHaveAttribute('aria-disabled', 'true')
		await trigger.click({ force: true })
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		await expect(page.locator(panelSelector)).toHaveCount(0)
		done()
	})

	test('controller: a button outside toggles it, Done inside closes it, and the reasons say so', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const trigger = page.getByRole('button', { name: 'Recovery codes' })
		await page.getByRole('button', { name: 'Toggle from outside' }).click()
		await expect(trigger).toHaveAttribute('aria-expanded', 'true')
		await expect(readout(page, 'open')).toHaveText('true')
		await expect(readout(page, 'reason')).toHaveText('imperative')
		await page.getByRole('button', { name: 'Done' }).click()
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		await expect(trigger).toBeFocused()
		await trigger.click()
		await expect(readout(page, 'reason')).toHaveText('trigger-press')
		await expect(readout(page, 'open')).toHaveText('true')
		done()
	})

	test('a canceled change keeps the panel closed', async ({ page }) => {
		const done = await open(page, 'canceled')
		const trigger = page.getByRole('button', { name: 'Locked section' })
		await trigger.click()
		await expect(readout(page, 'asked')).toHaveText('1')
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		await expect(page.locator(panelSelector)).toHaveCount(0)
		done()
	})

	test('keepMounted: the closed panel stays in the page, hidden, keeps what was typed, and still moves', async ({
		page,
	}) => {
		const done = await open(page, 'keep-mounted', slow)
		const trigger = page.getByRole('button', { name: 'Add a delivery note' })
		const panel = page.locator(panelSelector)
		await expect(panel).toHaveCount(1)
		await expect(panel).toBeHidden()
		await trigger.click()
		await settle(page)
		const target = await full(page)
		await page.getByLabel('Delivery note').fill('Front desk')
		await startHeights(page)
		await trigger.click()
		await expect(panel).toBeHidden()
		const frames = await stopHeights(page)
		expect(
			frames.filter((f) => f.ending && f.height > 1 && f.height < target - 1)
				.length,
		).toBeGreaterThanOrEqual(3)
		await expect(panel).toHaveCount(1)
		await trigger.click()
		await expect(page.getByLabel('Delivery note')).toHaveValue('Front desk')
		done()
	})

	test('hiddenUntilFound: the closed panel is findable, and a match opens it without motion', async ({
		page,
	}) => {
		const done = await open(page, 'hidden-until-found', slow)
		const trigger = page.getByRole('button', { name: 'Ingredients' })
		const panel = page.locator(panelSelector)
		await expect(panel).toHaveAttribute('hidden', 'until-found')
		await expect(page.getByText('cardamom', { exact: false })).toBeHidden()
		await startHeights(page)
		// What the browser fires on the panel when find in page matches its text.
		await panel.evaluate((node) =>
			node.dispatchEvent(new Event('beforematch', { bubbles: true })),
		)
		await expect(trigger).toHaveAttribute('aria-expanded', 'true')
		await settle(page)
		const target = await full(page)
		const frames = await stopHeights(page)
		expect(
			frames.filter(
				(f) =>
					f.present && !f.starting && f.height > 1 && f.height < target - 1,
			),
		).toEqual([])
		await expect(page.getByText('cardamom', { exact: false })).toBeVisible()
		done()
	})

	test('right to left: the chevron points to the start and turns down when open', async ({
		page,
	}) => {
		const done = await open(page, 'rtl')
		const closed = page
			.getByRole('button', { name: 'إعدادات متقدمة' })
			.locator('svg')
		const opened = page.getByRole('button', { name: 'الإشعارات' }).locator('svg')
		expect(await css(closed, 'scale')).toBe('-1 1')
		expect(await css(closed, 'rotate')).toBe('0deg')
		await expect.poll(() => css(opened, 'rotate')).toBe('-90deg')
		// The row starts at the inline start: the chevron after the label.
		const label = (await page
			.getByRole('button', { name: 'الإشعارات' })
			.locator('span')
			.boundingBox())!
		const glyph = (await opened.boundingBox())!
		expect(glyph.x + glyph.width).toBeLessThanOrEqual(label.x)
		done()
	})

	test('native attributes and handlers reach UI SDK’s parts, the app first; render changes the panel element; size and styles apply', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const root = page.getByTestId('native-root')
		const trigger = page.getByTestId('native-trigger')
		await expect(root).toHaveAttribute('id', 'native-collapsible')
		await expect(root).toHaveAttribute('data-slot', 'collapsible')
		expect(await css(root, 'margin-inline-start')).toBe('4px')
		// Glaze's class stays beside the app's style.
		expect(await css(root, 'display')).toBe('flex')
		await expect(
			page.getByRole('button', { name: 'Shipping' }),
		).toHaveAccessibleDescription('Rates by weight')
		await trigger.focus()
		await page.keyboard.press('Enter')
		await expect(readout(page, 'keys')).toHaveText('Enter')
		const panel = page.getByTestId('native-panel')
		await expect(panel).toHaveJSProperty('tagName', 'SECTION')
		await expect(panel).toHaveText('Ships in two days (open).')
		// `size` pins the compact step (4px row padding), `styles` composes after.
		const compact = page.getByTestId('compact-root')
		expect(
			await css(page.getByRole('button', { name: 'Compact' }), 'padding-top'),
		).toBe('4px')
		expect(
			await css(page.getByRole('button', { name: 'Shipping' }), 'padding-top'),
		).toBe('8px')
		expect(await css(compact, 'min-width')).toBe('240px')
		expect(await css(compact, 'display')).toBe('flex')
		const blocked = page.getByRole('button', { name: 'Blocked by the app' })
		await blocked.click()
		await expect(blocked).toHaveAttribute('aria-expanded', 'false')
		done()
	})

	test('unmounting leaves no collapsible alive', async ({ page }) => {
		const done = await open(page, 'controller')
		await skipOnDevServer(page)
		const trigger = page.getByRole('button', { name: 'Recovery codes' })
		await trigger.click()
		await settle(page)
		await trigger.hover()
		await trigger.click()
		await waitGone(page, panelSelector)
		await trigger.click()
		for (let round = 0; round < 10; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="collapsible"]'),
			)
			await switchStory(page, story('controller'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="collapsible"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="collapsible"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="collapsible"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees a collapsible something still holds', async ({
		page,
	}) => {
		await openStory(page, story('open'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="collapsible"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="collapsible"]'),
		)
		// The held root keeps its trigger and panel.
		expect(await detachedElements(page, '[data-slot^="collapsible"]')).toBe(3)
	})
})

test.describe('composed from the layers', () => {
	test('the same button, expanded state, panel and keys as the pre-bound disclosure', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const button = page.getByRole('button', {
				name: `${name} details`,
				exact: true,
			})
			await expect(button).toHaveAttribute('aria-expanded', 'false')
			await expect(button.locator('svg')).toHaveCount(1)
			await button.click()
			await expect(button).toHaveAttribute('aria-expanded', 'true')
			const panel = page.locator(
				`#${await button.getAttribute('aria-controls')}`,
			)
			await expect(panel).toHaveText(`${name}: three steps ran.`)
			await expect(panel).toBeVisible()
			await button.focus()
			await page.keyboard.press('Enter')
			await expect(button).toHaveAttribute('aria-expanded', 'false')
			await expect(panel).toBeHidden()
			await page.keyboard.press('Space')
			await expect(button).toHaveAttribute('aria-expanded', 'true')
		}
		done()
	})
})
