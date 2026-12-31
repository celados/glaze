import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { holdAnimations } from '../animation-clock'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Tabs on UI SDK (docs/ui-sdk-migration/components/tabs.md): the look, the
// indicator's motion and Glaze's layering. Keyboard, focus and ARIA are the
// conformance contract (tests/conformance/tabs.contract.ts). Everything reads
// what a user or assistive technology observes (role, ARIA, focus, computed
// style, geometry) or what the DOM contract lists (data-slot, data-selected).

const story = (name: string) => `fluid-tabs--${name}`

type Globals = Record<string, string>

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
async function open(page: Page, name: string, globals: Globals = {}) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name), globals)
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const tab = (scope: Page | Locator, name: string) =>
	scope.getByRole('tab', { name, exact: true })
const indicator = (scope: Page | Locator) =>
	scope.locator('[data-slot="tabs-indicator"]').first()

type Box = { x: number; y: number; width: number; height: number }
const box = async (locator: Locator): Promise<Box> =>
	(await locator.boundingBox())!

const css = (target: Locator, property: string, pseudo?: string) =>
	target.evaluate(
		(node, [name, element]) =>
			getComputedStyle(node, element ?? null).getPropertyValue(name!),
		[property, pseudo] as const,
	)

/** The hover pills in the tab list: one while lit (the sliding surface). */
const pills = (scope: Page | Locator) =>
	scope.locator('[data-slot="tabs-list"] > [data-slot="fluid-hover-highlight"]')
const pill = (scope: Page | Locator) => pills(scope).last()
/** Whether the pill has settled on `target`'s box (to the pixel). */
const pillOver = async (scope: Page | Locator, target: Locator) => {
	if ((await pills(scope).count()) === 0) return false
	const [a, b] = [await box(pill(scope)), await box(target)]
	return (
		Math.abs(a.x - b.x) < 1 &&
		Math.abs(a.y - b.y) < 1 &&
		Math.abs(a.width - b.width) < 1 &&
		Math.abs(a.height - b.height) < 1
	)
}

/** The indicator's largest distance from the tab's box, in px. */
const offset = async (scope: Page | Locator, name: string) => {
	const [a, b] = await Promise.all([
		box(indicator(scope)),
		box(tab(scope, name)),
	])
	return Math.max(
		Math.abs(a.x - b.x),
		Math.abs(a.y - b.y),
		Math.abs(a.width - b.width),
		Math.abs(a.height - b.height),
	)
}

/** Waits until the indicator covers the tab and has stopped moving. */
async function settledOn(scope: Page | Locator, name: string) {
	await expect.poll(() => offset(scope, name)).toBeLessThanOrEqual(0.5)
	await expect
		.poll(() => indicator(scope).evaluate((el) => el.getAnimations().length))
		.toBe(0)
}

/**
 * Samples the indicator's left edge every frame for `ms` after `act`; returns
 * the distinct positions in order.
 */
async function sampleTravel(page: Page, act: () => Promise<void>, ms: number) {
	await page.evaluate((ms) => {
		const w = window as unknown as { __travel: number[] }
		w.__travel = []
		const start = performance.now()
		const tick = () => {
			const el = document.querySelector('[data-slot="tabs-indicator"]')
			if (el) w.__travel.push(el.getBoundingClientRect().x)
			if (performance.now() - start < ms) requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	}, ms)
	await act()
	await page.waitForTimeout(ms + 50)
	const xs = await page.evaluate(
		() => (window as unknown as { __travel: number[] }).__travel,
	)
	return xs.filter((x, i) => i === 0 || Math.abs(x - xs[i - 1]!) > 0.05)
}

/**
 * A duration of the generated `motion` group, in ms, as
 * scripts/generate-motion-tokens.mjs wrote it into src/styles/tokens.stylex.ts
 * (`bun run lint` fails when it is stale against fluidSpring).
 */
function generatedMs(key: string) {
	const source = readFileSync(
		new URL('../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const value = new RegExp(`\\b${key}: '(\\d+)ms'`).exec(source)?.[1]
	if (!value) throw new Error(`motion.${key} not found in tokens.stylex.ts`)
	return Number(value)
}

test.describe('Tabs', () => {
	test('FF Basic: tabs sit on the control height, the selected one carries the tint and a semibold label', async ({
		page,
	}) => {
		const done = await open(page, 'basic')
		const tabs = page.getByRole('tab')
		await expect(tabs).toHaveCount(4)
		for (const t of await tabs.all()) expect((await box(t)).height).toBe(36)
		const selected = tabs.first()
		await expect(selected).toHaveAttribute('aria-selected', 'true')
		await settledOn(page, await selected.innerText())
		// The tint is the indicator, not the tab; the tab stays transparent.
		expect(await css(indicator(page), 'background-color')).not.toBe(
			'rgba(0, 0, 0, 0)',
		)
		expect(await css(selected, 'background-color')).toBe('rgba(0, 0, 0, 0)')
		const label = (t: Locator) => t.locator('span:not([aria-hidden]) >> nth=-1')
		const on = await css(label(selected), 'color')
		const off = await css(label(tabs.nth(1)), 'color')
		expect(on).not.toBe(off)
		// `font.semibold` on the selected label, `font.normal` on the others.
		expect(await css(label(selected), 'font-variation-settings')).toContain(
			'"wght" 550',
		)
		expect(await css(label(tabs.nth(1)), 'font-variation-settings')).not.toBe(
			await css(label(selected), 'font-variation-settings'),
		)
		done()
	})

	test('a selected tab does not widen: the semibold copy reserves its width', async ({
		page,
	}) => {
		const done = await open(page, 'basic')
		const second = page.getByRole('tab').nth(1)
		// Measure the resting layout: the label font loaded, the first tab settled.
		await page.evaluate(async () => {
			await document.fonts.ready
		})
		await settledOn(page, await page.getByRole('tab').first().innerText())
		const before = (await box(second)).width
		await second.click()
		await expect(second).toHaveAttribute('aria-selected', 'true')
		await settledOn(page, await second.innerText())
		expect((await box(second)).width).toBeCloseTo(before, 1)
		done()
	})

	/** Positions strictly between the start and the end of a sampled travel. */
	const inFlight = (xs: number[]) =>
		xs.filter((x) => Math.abs(x - xs[0]!) > 2 && Math.abs(x - xs.at(-1)!) > 2)

	test('the indicator travels to a clicked tab on the moderate spring, the first move included', async ({
		page,
	}) => {
		const done = await open(page, 'underline-with-icons', { tempo: '5' })
		await settledOn(page, 'Overview')
		// The first move after mount: UI SDK writes the geometry a task before
		// it marks the direction (automatic activation), so a rule keyed on
		// `data-activation-direction="none"` would cut it to a jump.
		const first = await sampleTravel(
			page,
			() => tab(page, 'Discussion').click(),
			1100,
		)
		expect(inFlight(first).length).toBeGreaterThanOrEqual(8)
		// Monotonic, no overshoot past the target (the moderate spring has no bounce).
		for (let i = 1; i < first.length; i++)
			expect(first[i]!).toBeGreaterThanOrEqual(first[i - 1]! - 0.05)
		await settledOn(page, 'Discussion')
		// And back.
		const back = await sampleTravel(
			page,
			() => tab(page, 'Tasks').click(),
			1100,
		)
		expect(inFlight(back).length).toBeGreaterThanOrEqual(8)
		await settledOn(page, 'Tasks')
		done()
	})

	test('the first key press after mount travels too', async ({ page }) => {
		const done = await open(page, 'underline-with-icons', { tempo: '5' })
		await settledOn(page, 'Overview')
		await tab(page, 'Overview').focus()
		const xs = await sampleTravel(
			page,
			() => page.keyboard.press('ArrowRight'),
			1100,
		)
		await expect(tab(page, 'Tasks')).toHaveAttribute('aria-selected', 'true')
		expect(inFlight(xs).length).toBeGreaterThanOrEqual(8)
		await settledOn(page, 'Tasks')
		done()
	})

	test('at 1× the indicator starts at the press and settles within the moderate spring token', async ({
		page,
	}) => {
		// The expected travel is the generated token, not a literal.
		const travelMs = generatedMs('moderateSpringDuration')
		const done = await open(page, 'with-icons')
		await settledOn(page, 'Teamspaces')
		const timing = await indicator(page).evaluate((el) => {
			const style = getComputedStyle(el)
			return {
				property: style.transitionProperty,
				duration: style.transitionDuration,
				delay: style.transitionDelay,
			}
		})
		expect(timing.property).toBe('left, top, width, height, opacity')
		const travel = `${travelMs / 1000}s`
		expect(timing.duration).toBe(
			`${travel}, ${travel}, ${travel}, ${travel}, ${generatedMs('colorFade') / 1000}s`,
		)
		expect(generatedMs('colorFade')).toBe(80)
		// No delay on any property: a delay would hold the indicator still and
		// then move it late, which the frames below also catch.
		expect(timing.delay.split(', ').every((d) => d === '0s')).toBe(true)
		// Measured on the animation clock (tests/animation-clock.ts), not wall-clock
		// frames: a busy machine skips frames but cannot reorder them. The
		// transitions are held in the frame they start; the frame counter says
		// when that was, and seeking them says where the indicator goes.
		const from = (await box(indicator(page))).x
		const to = (await box(tab(page, 'Shared'))).x
		expect(Math.abs(to - from)).toBeGreaterThan(20)
		await holdAnimations(page, '[data-slot="tabs-indicator"]', 'now')
		await page.evaluate(() => {
			const w = window as unknown as {
				__press: { frame: number; click: number; start: number }
			}
			const press = (w.__press = { frame: 0, click: -1, start: -1 })
			const el = document.querySelector('[data-slot="tabs-indicator"]')!
			const check = () => {
				if (press.start === -1 && el.getAnimations().length > 0)
					press.start = press.frame
			}
			const tick = () => {
				press.frame++
				check()
				if (press.frame < 600) requestAnimationFrame(tick)
			}
			requestAnimationFrame(tick)
			// UI SDK writes the geometry in the press's task: look right after it.
			new MutationObserver(check).observe(el, { attributes: true })
			document.addEventListener('click', () => (press.click = press.frame), {
				capture: true,
				once: true,
			})
		})
		await tab(page, 'Shared').click()
		await expect
			.poll(() =>
				page.evaluate(
					() =>
						(window as unknown as { __press: { start: number } }).__press.start,
				),
			)
			.toBeGreaterThanOrEqual(0)
		const press = await page.evaluate(
			() =>
				(window as unknown as { __press: { click: number; start: number } })
					.__press,
		)
		// The travel starts with the press: in its frame or the next, never
		// after a wait (a delay, a timer, a second frame of JavaScript).
		expect(press.click).toBeGreaterThanOrEqual(0)
		expect(press.start - press.click).toBeLessThanOrEqual(1)
		const steps = await indicator(page).evaluate((el) => {
			const geometry = new Set(['left', 'top', 'width', 'height'])
			const moving = el
				.getAnimations()
				.filter((a) =>
					geometry.has(
						String((a as { transitionProperty?: string }).transitionProperty),
					),
				)
			const timings = moving.map((a) => {
				a.pause()
				const t = a.effect!.getComputedTiming()
				return { duration: Number(t.duration), delay: Number(t.delay) }
			})
			const xs = [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
				for (const a of moving)
					a.currentTime =
						fraction * Number(a.effect!.getComputedTiming().duration)
				return el.getBoundingClientRect().x
			})
			for (const a of moving) a.finish()
			return { timings, xs }
		})
		// The travel is the token, with no delay.
		expect(steps.timings.length).toBeGreaterThan(0)
		for (const timing of steps.timings)
			expect(timing).toEqual({ duration: travelMs, delay: 0 })
		// It leaves the old tab at its start, moves at every step toward the new
		// one and lands on it at its end: an indicator that stops moving fails.
		const [first, ...rest] = steps.xs
		expect(Math.abs(first! - from)).toBeLessThanOrEqual(0.5)
		expect(Math.abs(steps.xs.at(-1)! - to)).toBeLessThanOrEqual(0.5)
		const direction = Math.sign(to - from)
		rest.forEach((x, i) =>
			expect((x - steps.xs[i]!) * direction).toBeGreaterThan(0.5),
		)
		await settledOn(page, 'Shared')
		done()
	})

	test('the indicator is on the selected tab from its first frame: no slide-in on mount', async ({
		page,
	}) => {
		await page.addInitScript(() => {
			const w = window as unknown as { __mount: number[][] }
			w.__mount = []
			const tick = () => {
				const el = document.querySelector('[data-slot="tabs-indicator"]')
				const t = document.querySelector(
					'[data-slot="tabs-tab"][data-selected]',
				)
				if (el && t) {
					const a = el.getBoundingClientRect()
					const b = t.getBoundingClientRect()
					w.__mount.push([a.x - b.x, a.width])
				}
				if (w.__mount.length < 30) requestAnimationFrame(tick)
			}
			requestAnimationFrame(tick)
		})
		const done = await open(page, 'underline-with-icons')
		await expect
			.poll(() =>
				page.evaluate(
					() => (window as unknown as { __mount: number[][] }).__mount.length,
				),
			)
			.toBe(30)
		const frames = await page.evaluate(
			() => (window as unknown as { __mount: number[][] }).__mount,
		)
		// Every painted frame: at the tab's left edge and never narrow (a slide
		// from the list's start, or a grow from zero, would show here).
		for (const [dx, width] of frames) {
			expect(Math.abs(dx!)).toBeLessThanOrEqual(0.5)
			expect(width!).toBeGreaterThan(50)
		}
		done()
	})

	test('hover previews the next click: one pill slides to the hovered tab, the selected tint stays', async ({
		page,
	}) => {
		const done = await open(page, 'with-icons')
		await settledOn(page, 'Teamspaces')
		const recents = tab(page, 'Recents')
		const favorites = tab(page, 'Favorites')
		await page.mouse.move(0, 0)
		await expect(pills(page)).toHaveCount(0)
		await recents.hover()
		await expect.poll(() => pillOver(page, recents)).toBe(true)
		// The selected tint keeps full opacity while another tab is previewed.
		await expect.poll(() => css(pill(page), 'opacity', '::before')).toBe('0.4')
		expect(await css(indicator(page), 'opacity')).toBe('1')
		// The pill is the selected tint at 40%, under the tab.
		expect(await css(pill(page), 'opacity', '::before')).toBe('0.4')
		expect(await css(pill(page), 'background-color', '::before')).toBe(
			await css(indicator(page), 'background-color'),
		)
		// The same pill slides to the next tab (one element, not a new one).
		const first = await pill(page).elementHandle()
		await favorites.hover()
		await expect.poll(() => pillOver(page, favorites)).toBe(true)
		expect(await pill(page).evaluate((el, prior) => el === prior, first)).toBe(
			true,
		)
		// The label fades for `motion.colorFade` (FF duration-80).
		const fade = `${generatedMs('colorFade') / 1000}s`
		expect(fade).toBe('0.08s')
		const labelFade = await recents.evaluate(
			(el) =>
				[...el.querySelectorAll('*')]
					.map((e) => getComputedStyle(e))
					.find(
						(s) => s.transitionProperty === 'color, font-variation-settings',
					)?.transitionDuration,
		)
		expect(labelFade).toBe(fade)
		// Hovering the selected tab needs no preview, and nothing dims.
		await tab(page, 'Teamspaces').hover()
		await expect(pills(page)).toHaveCount(0)
		await expect.poll(() => css(indicator(page), 'opacity')).toBe('1')
		await page.mouse.move(0, 0)
		done()
	})

	test('hover pill: never crosses the selected tab, holds in the seam, and a pointer entering the lit tab takes it over', async ({
		page,
	}) => {
		const done = await open(page, 'with-icons')
		await settledOn(page, 'Teamspaces')
		const [recents, favorites, shared] = [
			tab(page, 'Recents'),
			tab(page, 'Favorites'),
			tab(page, 'Shared'),
		]
		await favorites.click()
		await settledOn(page, 'Favorites')
		await page.mouse.move(0, 0)
		await expect(pills(page)).toHaveCount(0)
		// Jumping across the selected tab: a fresh pill (it fades in on the new
		// tab), not the one gliding over the selected tab.
		await recents.hover()
		await expect.poll(() => pillOver(page, recents)).toBe(true)
		const first = await pill(page).elementHandle()
		await shared.hover()
		await expect.poll(() => pillOver(page, shared)).toBe(true)
		expect(await pill(page).evaluate((el, prior) => el === prior, first)).toBe(
			false,
		)
		// Between two unselected tabs on one side, the same pill glides.
		await page.mouse.move(0, 0)
		await expect(pills(page)).toHaveCount(0)
		await tab(page, 'Teamspaces').hover()
		await expect.poll(() => pillOver(page, tab(page, 'Teamspaces'))).toBe(true)
		const same = await pill(page).elementHandle()
		await recents.hover()
		await expect.poll(() => pillOver(page, recents)).toBe(true)
		expect(await pill(page).evaluate((el, prior) => el === prior, same)).toBe(
			true,
		)
		// The seam between the lit tab and its (unselected) neighbour: the pill stays on the
		// lit tab, and a click there goes to it.
		const r = await box(recents)
		const seam = { x: r.x - 1, y: r.y + r.height / 2 }
		await page.mouse.move(seam.x, seam.y)
		await page.waitForTimeout(150)
		await expect.poll(() => pillOver(page, recents)).toBe(true)
		expect(await pills(page).count()).toBe(1)
		await page.mouse.click(seam.x, seam.y)
		await expect(recents).toHaveAttribute('aria-selected', 'true')
		await settledOn(page, 'Recents')
		// A tab lit by focus, then the pointer enters onto it: the pointer takes
		// the highlight over, and leaving for the next tab glides (no fresh pill).
		await page.mouse.move(0, 0)
		await expect(pills(page)).toHaveCount(0)
		await favorites.focus()
		await expect.poll(() => pillOver(page, favorites)).toBe(true)
		const lit = await pill(page).elementHandle()
		await favorites.hover()
		await shared.hover()
		await expect.poll(() => pillOver(page, shared)).toBe(true)
		expect(await pill(page).evaluate((el, prior) => el === prior, lit)).toBe(
			true,
		)
		await page.mouse.move(0, 0)
		done()
	})

	test('keyboard focus rings the tab; a click does not', async ({ page }) => {
		const done = await open(page, 'fixture')
		const overview = tab(page, 'Overview')
		await tab(page, 'Activity').click()
		expect(await css(tab(page, 'Activity'), 'outline-width')).toBe('0px')
		await overview.focus()
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('ArrowLeft')
		await expect(overview).toBeFocused()
		await expect.poll(() => css(overview, 'outline-width')).toBe('1px')
		expect(await css(overview, 'outline-style')).toBe('solid')
		expect(await css(overview, 'outline-offset')).toBe('1px')
		done()
	})

	test('underline: a 2px bar under the selected label on the hairline, and a hover pill on the control height', async ({
		page,
	}) => {
		const done = await open(page, 'underline-with-icons')
		const overview = tab(page, 'Overview')
		await settledOn(page, 'Overview')
		expect((await box(overview)).height).toBe(44)
		expect(await css(indicator(page), 'border-bottom-width')).toBe('2px')
		expect(await css(indicator(page), 'clip-path')).toBe('inset(0px 12px)')
		const list = page.getByRole('tablist', { name: 'Project' })
		expect(await css(list, 'background-size')).toBe('100% 1px')
		// The bar's bottom is the list's content bottom (the hairline).
		const [bar, listBox] = await Promise.all([box(indicator(page)), box(list)])
		expect(
			Math.abs(bar.y + bar.height - (listBox.y + listBox.height - 4)),
		).toBeLessThanOrEqual(0.5)
		await tab(page, 'Discussion').click()
		await expect(tab(page, 'Discussion')).toHaveAttribute(
			'aria-selected',
			'true',
		)
		await expect(page.getByText('Discussion content.')).toBeVisible()
		await settledOn(page, 'Discussion')
		const tasks = tab(page, 'Tasks')
		await tasks.hover()
		// The pill covers the tab's box; a transparent 4px border above and below
		// leaves it on the control height.
		await expect.poll(() => pillOver(page, tasks)).toBe(true)
		expect(await css(pill(page), 'border-top-width')).toBe('4px')
		expect(await css(pill(page), 'border-bottom-width')).toBe('4px')
		expect(await css(pill(page), 'background-clip')).toBe('padding-box')
		await page.mouse.move(0, 0)
		await expect(pills(page)).toHaveCount(0)
		done()
	})

	test('the page-level example switches the table below', async ({ page }) => {
		const done = await open(page, 'underline-page-level')
		await expect(page.getByRole('table', { name: 'Members' })).toBeVisible()
		await tab(page, 'Roles & permissions').click()
		await expect(page.getByRole('table', { name: 'Roles' })).toBeVisible()
		await expect(page.getByRole('table', { name: 'Members' })).toHaveCount(0)
		done()
	})

	test('one instance switches variants: the selection, the activation default and the look follow', async ({
		page,
	}) => {
		const done = await open(page, 'variant-switch')
		const switchTo = (name: string) =>
			page.getByTestId('variant-switch').getByRole('button', { name }).click()
		await tab(page, 'Tasks').click()
		for (const variant of ['underline', 'subtle']) {
			await switchTo(variant)
			await expect(tab(page, 'Tasks')).toHaveAttribute('aria-selected', 'true')
			await expect(page.locator('[data-slot="tabs-indicator"]')).toHaveCount(1)
			await settledOn(page, 'Tasks')
			expect(await css(indicator(page), 'border-bottom-width')).toBe(
				variant === 'underline' ? '2px' : '0px',
			)
		}
		// Subtle activates manually: arrows move focus, Enter selects.
		await tab(page, 'Tasks').focus()
		await page.keyboard.press('ArrowRight')
		await expect(tab(page, 'Discussion')).toBeFocused()
		await expect(tab(page, 'Tasks')).toHaveAttribute('aria-selected', 'true')
		await page.keyboard.press('Enter')
		await expect(tab(page, 'Discussion')).toHaveAttribute(
			'aria-selected',
			'true',
		)
		// Underline activates automatically.
		await switchTo('underline')
		await tab(page, 'Discussion').focus()
		await page.keyboard.press('ArrowRight')
		await expect(tab(page, 'Members')).toHaveAttribute('aria-selected', 'true')
		done()
	})

	for (const variant of ['subtle', 'underline'] as const)
		test(`vertical ${variant}: a column beside the panel, the indicator runs down it`, async ({
			page,
		}) => {
			const done = await open(page, `vertical-${variant}`)
			const names = ['Profile', 'Billing', 'Security', 'Notifications']
			const boxes = await Promise.all(names.map((n) => box(tab(page, n))))
			for (let i = 1; i < boxes.length; i++) {
				expect(Math.abs(boxes[i]!.x - boxes[0]!.x)).toBeLessThanOrEqual(1)
				expect(boxes[i]!.y).toBeGreaterThanOrEqual(
					boxes[i - 1]!.y + boxes[i - 1]!.height - 1,
				)
			}
			const list = await box(page.getByRole('tablist'))
			const panel = await box(page.getByRole('tabpanel'))
			expect(panel.x).toBeGreaterThanOrEqual(list.x + list.width - 1)
			expect(Math.abs(panel.y - list.y)).toBeLessThanOrEqual(8)
			await settledOn(page, 'Profile')
			await tab(page, 'Security').click()
			await settledOn(page, 'Security')
			if (variant === 'underline') {
				expect(await css(indicator(page), 'border-left-width')).toBe('2px')
				expect(await css(indicator(page), 'border-bottom-width')).toBe('0px')
			}
			done()
		})

	test('right to left: tabs run from the right, the vertical bar sits on the right edge', async ({
		page,
	}) => {
		const done = await open(page, 'rtl')
		const horizontal = page.getByRole('tablist', { name: 'RTL horizontal' })
		const [first, second] = await Promise.all([
			box(tab(horizontal, 'Overview')),
			box(tab(horizontal, 'Tasks')),
		])
		expect(first.x).toBeGreaterThan(second.x)
		await settledOn(horizontal, 'Overview')
		const vertical = page.getByRole('tablist', { name: 'RTL vertical' })
		await settledOn(vertical, 'Overview')
		const bar = indicator(vertical)
		expect(await css(bar, 'border-right-width')).toBe('2px')
		expect(await css(bar, 'border-left-width')).toBe('0px')
		// The build's minifier writes the same `0%` as `0`.
		expect(await css(vertical, 'background-position')).toMatch(/^100% 0(px|%)$/)
		await tab(vertical, 'Discussion').click()
		await settledOn(vertical, 'Discussion')
		done()
	})

	test('a selected tab that changes size keeps the indicator on it, in a list that scrolls', async ({
		page,
	}) => {
		const done = await open(page, 'resize')
		await settledOn(page, 'Tasks')
		await page.getByRole('button', { name: 'Longer label' }).click()
		await settledOn(page, 'Tasks assigned to me')
		await page.getByRole('button', { name: 'Narrow frame' }).click()
		const list = page.getByRole('tablist', { name: 'Resizing' })
		await expect
			.poll(() => list.evaluate((el) => el.scrollWidth > el.clientWidth))
			.toBe(true)
		const fadeMetrics = await list.evaluate((el) => {
			const cs = getComputedStyle(el)
			return {
				maskImage: cs.maskImage,
				animationTimeline: cs.animationTimeline,
			}
		})
		expect(fadeMetrics.maskImage).toContain('linear-gradient')
		expect(fadeMetrics.animationTimeline).toContain('scroll(self inline)')
		await settledOn(page, 'Tasks assigned to me')
		// A tab selected from past the edge stops clear of the 32px fade.
		const tasks = tab(page, 'Tasks assigned to me')
		await tasks.focus()
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('Enter')
		await settledOn(page, 'Members')
		await page.keyboard.press('ArrowLeft')
		// Manual activation reveals focus before Enter changes the panel.
		await expect(tasks).toBeFocused()
		await expect(tab(page, 'Members')).toHaveAttribute('aria-selected', 'true')
		await expect(tasks).toBeInViewport({ ratio: 0.99 })
		await page.keyboard.press('Enter')
		await settledOn(page, 'Tasks assigned to me')
		await expect
			.poll(async () => (await box(tasks)).x - (await box(list)).x)
			.toBeGreaterThanOrEqual(31)
		// Scrolled, the indicator scrolls with its tab.
		await list.evaluate((el) => (el.scrollLeft = el.scrollWidth))
		await settledOn(page, 'Tasks assigned to me')
		await page.setViewportSize({ width: 600, height: 800 })
		await settledOn(page, 'Tasks assigned to me')
		done()
	})

	test('rapid clicks interrupt the indicator; it settles on the last tab, and again after a viewport change', async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		for (const name of [
			'Overview',
			'Settings',
			'Activity',
			'Overview',
			'Settings',
		])
			await tab(page, name).click()
		await settledOn(page, 'Settings')
		await page.setViewportSize({ width: 390, height: 844 })
		await settledOn(page, 'Settings')
		done()
	})

	test('reduced motion: the indicator lands at once, the hover fade stays', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const done = await open(page, 'with-icons', { tempo: '5' })
		await settledOn(page, 'Teamspaces')
		expect(await css(indicator(page), 'transition-property')).toBe('opacity')
		const xs = await sampleTravel(page, () => tab(page, 'Shared').click(), 400)
		// One jump, no frames in between.
		const target = (await box(tab(page, 'Shared'))).x
		expect(
			xs.filter((x) => Math.abs(x - xs[0]!) > 1 && Math.abs(x - target) > 1),
		).toEqual([])
		// The hover pill jumps too: on the next frames it is on the new tab.
		await tab(page, 'Recents').hover()
		await expect.poll(() => pillOver(page, tab(page, 'Recents'))).toBe(true)
		await tab(page, 'Favorites').hover()
		await page.evaluate(
			() =>
				new Promise((r) =>
					requestAnimationFrame(() => requestAnimationFrame(r)),
				),
		)
		expect(await pillOver(page, tab(page, 'Favorites'))).toBe(true)
		done()
	})

	test('composed from the layers: the same roles, names, selection, keyboard and indicator as the pre-bound tabs', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const scope = page.locator(`[data-key="${name.toLowerCase()}"]`)
			const list = scope.getByRole('tablist', { name })
			await expect(list.getByRole('tab')).toHaveCount(3)
			await expect(list.locator('[data-slot="tabs-tab"] svg')).toHaveCount(3)
			const panel = (label: string) =>
				scope.getByRole('tabpanel', { name: label })
			await expect(tab(list, 'Recent')).toHaveAttribute('aria-selected', 'true')
			await expect(panel('Recent')).toHaveText(`${name}: Recent files`)
			await settledOn(scope, 'Recent')
			// Manual activation (Glaze's subtle default): arrows move focus,
			// Enter or Space selects.
			await tab(list, 'Recent').focus()
			await page.keyboard.press('ArrowRight')
			await expect(tab(list, 'Starred')).toBeFocused()
			await expect(tab(list, 'Recent')).toHaveAttribute('aria-selected', 'true')
			await page.keyboard.press('Enter')
			await expect(tab(list, 'Starred')).toHaveAttribute(
				'aria-selected',
				'true',
			)
			await expect(panel('Starred')).toHaveText(`${name}: Starred files`)
			await settledOn(scope, 'Starred')
			await page.keyboard.press('End')
			await expect(tab(list, 'Shared')).toBeFocused()
			await page.keyboard.press('Space')
			await expect(tab(list, 'Shared')).toHaveAttribute('aria-selected', 'true')
			await page.keyboard.press('Home')
			await expect(tab(list, 'Recent')).toBeFocused()
			await tab(list, 'Recent').click()
			await expect(tab(list, 'Recent')).toHaveAttribute('aria-selected', 'true')
			await settledOn(scope, 'Recent')
		}
		done()
	})

	test('activeLabel: only the selected tab opens its label; the collapsed ones keep their names', async ({
		page,
	}) => {
		const done = await open(page, 'active-label', { tempo: '5' })
		const width = (t: Locator) =>
			t.evaluate(
				(el) =>
					el.querySelector('span[class] > span[class]')?.getBoundingClientRect()
						.width ?? -1,
			)
		const teamspaces = tab(page, 'Teamspaces')
		const recents = tab(page, 'Recents')
		expect(await width(teamspaces)).toBeGreaterThan(40)
		expect(await width(recents)).toBe(0)
		await expect(recents).toHaveAccessibleName('Recents')
		await recents.click()
		// Opening on the fast spring, at 5×: caught mid-way, then open.
		await expect.poll(() => width(recents)).toBeGreaterThan(5)
		await expect.poll(() => width(recents)).toBeGreaterThan(40)
		await expect.poll(() => width(teamspaces)).toBe(0)
		await expect(teamspaces).toHaveAccessibleName('Teamspaces')
		await settledOn(page, 'Recents')
		done()
	})

	test.describe('in forced colors', () => {
		test.use({ forcedColors: 'active' })

		test('the selection is an outline (subtle) or a bar (underline) in Highlight; the ring is an outline', async ({
			page,
		}) => {
			const done = await open(page, 'fixture')
			expect(
				await page.evaluate(
					() => matchMedia('(forced-colors: active)').matches,
				),
			).toBe(true)
			await settledOn(page, 'Overview')
			expect(await css(indicator(page), 'outline-style')).toBe('solid')
			expect(await css(indicator(page), 'outline-width')).toBe('2px')
			const highlight = await page.evaluate(() => {
				const probe = document.createElement('span')
				probe.style.color = 'Highlight'
				document.body.append(probe)
				const color = getComputedStyle(probe).color
				probe.remove()
				return color
			})
			expect(await css(indicator(page), 'outline-color')).toBe(highlight)
			const overview = tab(page, 'Overview')
			await overview.focus()
			await page.keyboard.press('ArrowRight')
			await page.keyboard.press('ArrowLeft')
			await expect.poll(() => css(overview, 'outline-width')).toBe('1px')
			expect(await css(overview, 'outline-color')).toBe(highlight)
			done()
			const underline = await open(page, 'underline-basic')
			await settledOn(page, 'Overview')
			expect(await css(indicator(page), 'border-bottom-color')).toBe(highlight)
			underline()
		})
	})

	test('controller: typed value, a selection from outside, a refused change and none', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const readout = (name: string) => page.locator(`[data-readout="${name}"]`)
		await page.getByRole('button', { name: 'Show Sent' }).click()
		await expect(tab(page, 'Sent')).toHaveAttribute('aria-selected', 'true')
		await expect(readout('value')).toHaveText('sent')
		await expect(readout('reason')).toHaveText('imperative')
		await settledOn(page, 'Sent')
		// Archive is refused in onValueChange: nothing moves.
		await tab(page, 'Archive').click()
		await expect(readout('reason')).toHaveText('item-press')
		await expect(tab(page, 'Archive')).toHaveAttribute('aria-selected', 'false')
		await expect(tab(page, 'Sent')).toHaveAttribute('aria-selected', 'true')
		await settledOn(page, 'Sent')
		// `null` selects nothing: no tab, no panel, no indicator box.
		await page.getByRole('button', { name: 'Select none' }).click()
		await expect(readout('value')).toHaveText('null')
		await expect(
			page.locator('[role="tab"][aria-selected="true"]'),
		).toHaveCount(0)
		await expect(page.getByRole('tabpanel')).toHaveCount(0)
		await expect.poll(async () => (await box(indicator(page))).width).toBe(0)
		// A click selects again, and the indicator lands on it.
		await tab(page, 'Drafts').click()
		await settledOn(page, 'Drafts')
		done()
	})

	test('keepMounted keeps a panel and its draft while another shows', async ({
		page,
	}) => {
		const done = await open(page, 'keep-mounted')
		await page.getByRole('textbox', { name: 'Message' }).fill('Draft reply')
		await tab(page, 'Formatting').click()
		await expect(page.getByRole('textbox', { name: 'Message' })).toBeHidden()
		await tab(page, 'Reply').click()
		await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue(
			'Draft reply',
		)
		done()
	})

	test('hiddenUntilFound keeps closed panels findable', async ({ page }) => {
		const done = await open(page, 'find-in-page')
		const hidden = page.locator('[data-slot="tabs-panel"]:not([data-selected])')
		await expect(hidden).toHaveAttribute('hidden', 'until-found')
		await expect(hidden).toContainText('restocking fee')
		done()
	})

	test('tabs that navigate: each tab is a link, the route selects it', async ({
		page,
	}) => {
		for (const variant of ['underline', 'subtle'] as const) {
			const done = await open(page, `links-${variant}`)
			const list = page.getByRole('tablist', { name: 'Project' })
			await expect(list.getByRole('tab')).toHaveCount(4)
			const discussion = tab(page, 'Discussion')
			expect(await discussion.evaluate((el) => el.tagName)).toBe('A')
			await expect(discussion).toHaveAttribute('href', '#/discussion')
			await discussion.click()
			await expect(discussion).toHaveAttribute('aria-selected', 'true')
			await expect(page.locator('[data-key="page"]')).toHaveText('discussion')
			expect(await page.evaluate(() => location.hash)).toBe('#/discussion')
			await settledOn(page, 'Discussion')
			await page.goBack()
			await expect(tab(page, 'Overview')).toHaveAttribute(
				'aria-selected',
				'true',
			)
			await settledOn(page, 'Overview')
			done()
		}
	})

	test('tabs that navigate through a router link: no document load', async ({
		page,
	}) => {
		const done = await open(page, 'links-router')
		await page.evaluate(() => {
			;(window as unknown as { marker: string }).marker = 'same-document'
		})
		await tab(page, 'Members').click()
		await expect(tab(page, 'Members')).toHaveAttribute('aria-selected', 'true')
		expect(
			await page.evaluate(
				() => (window as unknown as { marker: string }).marker,
			),
		).toBe('same-document')
		await settledOn(page, 'Members')
		done()
	})

	test('a router link leaves modified and non-primary clicks to the browser: the route stays', async ({
		page,
		context,
	}) => {
		const done = await open(page, 'links-router')
		await tab(page, 'Tasks').click()
		await expect(tab(page, 'Tasks')).toHaveAttribute('aria-selected', 'true')
		const hash = () => page.evaluate(() => location.hash)
		expect(await hash()).toBe('#/tasks')
		// A click a router Link must not take: the browser opens the link
		// elsewhere (a new tab or window) or shows its menu; this page stays.
		context.on('page', (opened) => void opened.close())
		const members = tab(page, 'Members')
		const clicks: Parameters<Locator['click']>[0][] = [
			// Which modifier opens a link elsewhere is the platform's: Meta on
			// macOS, Control on Linux and Windows. The others (a bare Meta on
			// Linux, say) are ordinary clicks there, so they are not listed.
			{ modifiers: ['ControlOrMeta'] },
			{ modifiers: ['Shift'] },
			{ button: 'middle' },
		]
		for (const options of clicks) {
			await members.click(options)
			// Let a navigation the click would have started land first.
			await page.evaluate(
				() =>
					new Promise((done) => requestAnimationFrame(() => setTimeout(done))),
			)
			expect(await hash(), JSON.stringify(options)).toBe('#/tasks')
			await expect(tab(page, 'Tasks')).toHaveAttribute('aria-selected', 'true')
			await expect(members).toHaveAttribute('aria-selected', 'false')
		}
		await page.keyboard.press('Escape')
		// A plain primary click still navigates in place.
		await members.click()
		await expect(members).toHaveAttribute('aria-selected', 'true')
		expect(await hash()).toBe('#/members')
		done()
	})

	test('underline with activation="manual": arrows do not select, so they start no load', async ({
		page,
	}) => {
		const done = await open(page, 'underline-manual')
		const loads = page.locator('[data-readout="loads"]')
		await tab(page, 'Overview').focus()
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('ArrowRight')
		await expect(tab(page, 'Discussion')).toBeFocused()
		await expect(loads).toHaveText('none')
		await page.keyboard.press('Enter')
		await expect(loads).toHaveText('discussion')
		await settledOn(page, 'Discussion')
		done()
	})

	test('panels before the list (a bottom tab bar) work as tabs', async ({
		page,
	}) => {
		const done = await open(page, 'panels-first')
		await expect(tab(page, 'Tasks')).toHaveAttribute('aria-selected', 'true')
		await expect(page.getByRole('tabpanel')).toHaveText('Tasks screen.')
		const [panel, list] = await Promise.all([
			box(page.getByRole('tabpanel')),
			box(page.getByRole('tablist')),
		])
		expect(panel.y).toBeLessThan(list.y)
		await tab(page, 'Members').click()
		await expect(page.getByRole('tabpanel')).toHaveText('Members screen.')
		await settledOn(page, 'Members')
		done()
	})

	test('native attributes, handlers and render reach the parts, the app first', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		await expect(page.getByTestId('native-tabs')).toHaveAttribute(
			'data-slot',
			'tabs',
		)
		await expect(page.getByTestId('native-tabs')).toHaveCSS(
			'margin-inline-start',
			'2px',
		)
		await expect(page.getByRole('tablist')).toHaveAttribute('id', 'native-list')
		const list = tab(page, 'List')
		await expect(list).toHaveAttribute('data-probe', 'list')
		await expect(page.getByRole('tabpanel')).toHaveAttribute(
			'id',
			'native-panel',
		)
		await expect(page.getByRole('tabpanel')).toHaveAttribute(
			'data-probe',
			'panel',
		)
		await list.focus()
		await page.keyboard.press('ArrowRight')
		await expect(page.locator('[data-readout="keys"]')).toHaveText('ArrowRight')
		const board = tab(page, 'Board')
		await expect(board).toBeFocused()
		// The board tab prevents the arrows: UI SDK does not move on to Table.
		await page.keyboard.press('ArrowRight')
		await expect(board).toBeFocused()
		// `render` and a class function of the tab's state.
		const table = page.getByTestId('rendered-tab')
		await expect(table).toHaveAttribute('role', 'tab')
		await expect(table).toHaveClass(/app-idle/)
		await table.click()
		await expect(table).toHaveClass(/app-selected/)
		await expect(page.locator('[data-readout="view"]')).toHaveText('table')
		done()
	})

	test('unmounting leaves no tab part alive', async ({ page }) => {
		const done = await open(page, 'with-icons')
		await skipOnDevServer(page)
		for (let round = 0; round < 6; round++) {
			await tab(page, 'Favorites').click()
			await tab(page, 'Recents').hover()
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="tabs"]'),
			)
			await switchStory(page, story('with-icons'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="tabs"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="tabs"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="tabs"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees tabs something still holds', async ({ page }) => {
		await openStory(page, story('with-icons'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="tabs-list"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="tabs-list"]'),
		)
		// One held node keeps its detached tree: the list and its four tabs.
		expect(await detachedElements(page, '[data-slot="tabs-tab"]')).toBe(4)
	})
})
