import { readFileSync } from 'node:fs'

import { holdAnimations, stepAnimation } from '../../../animation-clock'
import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	sampleThroughHydration,
	serverSection,
	watchWarnings,
} from '../hydration'

// Accordion (docs/ui-sdk-migration/components/accordion.md): the server renders
// the headings, the triggers' state and the open panel, leaves closed panels
// out (or `hidden="until-found"`), and the client claims those nodes; the
// panel open by default shows at once, with no height animation at
// hydration, and the hydrated triggers toggle.
test('Accordion hydrates its server nodes: the open panel shows at once, closed ones are out or findable', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'accordion')
	const section = (id: string) => {
		const start = html.indexOf(`data-testid="${id}"`)
		return html.slice(start, html.indexOf('</section>', start))
	}
	const plain = section('accordion-default')
	expect(plain).toMatch(/<h3[^>]*data-slot="accordion-header"/)
	expect(plain).toMatch(
		/<button[^>]*aria-expanded="true"[^>]*>(?:(?!<\/button>).)*Beta question/,
	)
	expect(plain).toMatch(
		/<button[^>]*aria-expanded="false"[^>]*>(?:(?!<\/button>).)*Alpha question/,
	)
	expect(plain).toMatch(
		/role="region"[^>]*>(?:(?!<\/div>).)*<div[^>]*>Beta answer/,
	)
	expect(plain).not.toMatch(/Alpha answer|Gamma answer/)
	const findable = section('accordion-findable')
	expect(findable).toMatch(
		/hidden="until-found"[^>]*>(?:(?!<\/div>).)*<div[^>]*>Findable answer/,
	)

	// Every frame from page load through hydration (sampleThroughHydration):
	// the open panel has its full height, and the open item's chevron (box and
	// glyph, the angle a user sees) only ever turns toward open: it turns once
	// at mount and hydration never sets it back.
	const sampler = await sampleThroughHydration(page, () => {
		const scope = '[data-testid="accordion-default"]'
		const panel = document.querySelector<HTMLElement>(
			`${scope} [data-slot="accordion-panel"]`,
		)
		const inner = panel?.firstElementChild as HTMLElement | null
		const svg = document.querySelector(
			`${scope} [data-slot="accordion-trigger"][data-open] svg`,
		)
		if (!panel || !inner || !svg) return null
		const degrees = (element: Element) => {
			const rotate = getComputedStyle(element).rotate
			return rotate === 'none' ? 0 : Number.parseFloat(rotate)
		}
		return {
			shortfall: panel.getBoundingClientRect().height - inner.offsetHeight,
			angle: degrees(svg) + degrees(svg.parentElement!),
		}
	})
	await hydrated(page)
	const nodes = await claimed(page, 'accordion')
	expect(nodes.count).toBeGreaterThan(10)
	expect(nodes.connected).toBe(true)
	const frames = await sampler.samples()
	expect(frames.some(({ hydrated }) => hydrated)).toBe(true)
	for (const [i, { value }] of frames.entries()) {
		expect(Math.abs(value.shortfall)).toBeLessThanOrEqual(0.5)
		if (i > 0)
			expect(value.angle).toBeGreaterThanOrEqual(
				frames[i - 1]!.value.angle - 0.5,
			)
	}
	expect(frames.at(-1)!.value.angle).toBeCloseTo(90, 1)

	// Live after hydration.
	await page.getByRole('button', { name: 'Gamma question' }).click()
	await expect(
		page.getByRole('region', { name: 'Gamma question' }),
	).toBeVisible()
	await expect(page.getByText('Beta answer')).toHaveCount(0)
	expect(warnings).toEqual([])
})

// The open item's chevron turns once, on the server HTML, before any script
// (a CSS animation of the glyph); hydrating then does not turn it again. The
// old Ark accordion turned it once too, at hydration, from the server's rest
// pose (docs/ui-sdk-migration/components/accordion.md, Chevron turn at mount).
// The turn is 100ms, six frames at 60Hz: its course is read by stepping its
// clock (tests/animation-clock.ts), never by hoping a frame lands inside it.
const openGlyph =
	'[data-testid="accordion-default"] [data-slot="accordion-trigger"][data-open] svg'

/** The angle a user sees: the chevron box's `rotate` plus the glyph's own. */
const seenAngle = (svg: Element) => {
	const degrees = (element: Element) => {
		const rotate = getComputedStyle(element).rotate
		return rotate === 'none' ? 0 : Number.parseFloat(rotate)
	}
	return degrees(svg) + degrees(svg.parentElement!)
}

/** A motion token's 1× duration in ms, as src/styles/tokens.stylex.ts has it. */
function tokenMs(key: string) {
	const source = readFileSync(
		new URL('../../../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const match = new RegExp(`\\b${key}: '([\\d.]+)ms'`).exec(source)
	if (!match) throw new Error(`motion.${key} not found`)
	return Number(match[1])
}

test('Accordion: on the server HTML the open chevron turns from rest to open, for the fast spring', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	await holdAnimations(page, openGlyph, 'load')
	await held(page)
	const turn = await stepAnimation(page.locator(openGlyph), seenAngle)
	expect(turn.duration).toBe(tokenMs('fastSpringDuration'))
	const angles = turn.steps.map((step) => step.value)
	// From rest, through the angles between, to open, never back.
	expect(angles[0]).toBeCloseTo(0, 1)
	expect(angles[1]).toBeGreaterThan(15)
	expect(angles[1]).toBeLessThan(80)
	for (const [i, angle] of angles.entries())
		if (i > 0) expect(angle).toBeGreaterThan(angles[i - 1]!)
	expect(angles[3]).toBeLessThan(90)
	expect(angles.at(-1)).toBeCloseTo(90, 1)
	expect(warnings).toEqual([])
})

test('Accordion: hydration keeps the open chevron, turned, and does not replay its turn', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	// Installed before the page opens: the glyph's animation events, its
	// animation as it starts, and its angle on every frame.
	await page.addInitScript((selector) => {
		const w = window as unknown as {
			__starts: Element[]
			__ends: Element[]
			__turn: Animation | null
			__angles: number[]
		}
		w.__starts = []
		w.__ends = []
		w.__turn = null
		w.__angles = []
		const glyph = () => document.querySelector(selector)
		document.addEventListener(
			'animationstart',
			(event) => {
				const svg = event.target as Element
				if (svg !== glyph()) return
				w.__starts.push(svg)
				w.__turn ??=
					svg
						.getAnimations()
						.find(
							(a) =>
								(a as CSSAnimation).animationName ===
								(event as AnimationEvent).animationName,
						) ?? null
			},
			true,
		)
		document.addEventListener(
			'animationend',
			(event) => {
				if (event.target === glyph()) w.__ends.push(event.target as Element)
			},
			true,
		)
		const degrees = (element: Element) => {
			const rotate = getComputedStyle(element).rotate
			return rotate === 'none' ? 0 : Number.parseFloat(rotate)
		}
		const tick = () => {
			const svg = glyph()
			if (svg) w.__angles.push(degrees(svg) + degrees(svg.parentElement!))
			requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	}, openGlyph)
	await held(page)
	type Watch = {
		__starts: Element[]
		__ends: Element[]
		__turn: Animation | null
		__angles: number[]
		__glyph: Element
	}
	// On the server HTML: the turn started once and finished, on this glyph.
	await expect
		.poll(() =>
			page.evaluate(() => (window as unknown as Watch).__starts.length),
		)
		.toBe(1)
	await page.evaluate(async () => {
		await (window as unknown as Watch).__turn?.finished
	})
	await expect
		.poll(() => page.evaluate(() => (window as unknown as Watch).__ends.length))
		.toBe(1)
	const glyph = page.locator(openGlyph)
	expect(await glyph.evaluate(seenAngle)).toBeCloseTo(90, 1)
	await page.evaluate((selector) => {
		const w = window as unknown as Watch
		w.__glyph = document.querySelector(selector)!
		w.__angles = []
	}, openGlyph)
	await hydrateNow(page)
	// A bounded window after hydration: 20 frames.
	await page.evaluate(
		() =>
			new Promise<void>((resolve) => {
				let left = 20
				const tick = () => (--left ? requestAnimationFrame(tick) : resolve())
				requestAnimationFrame(tick)
			}),
	)
	const after = await page.evaluate((selector) => {
		const w = window as unknown as Watch
		const svg = document.querySelector(selector)
		return {
			same: svg === w.__glyph && w.__starts.every((s) => s === w.__glyph),
			starts: w.__starts.length,
			running: svg?.getAnimations().length,
			angles: w.__angles,
		}
	}, openGlyph)
	// The same glyph, claimed, at 90° on every frame, and no turn started again.
	expect(after.same).toBe(true)
	expect(after.starts).toBe(1)
	expect(after.running).toBe(0)
	expect(after.angles.length).toBeGreaterThanOrEqual(20)
	for (const angle of after.angles) expect(angle).toBeCloseTo(90, 1)
	expect(warnings).toEqual([])
})
