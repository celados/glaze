// Browser side of the site design oracle: load one page of one site in a frozen, themed
// context, run the scenario's steps, and measure every pair's element (box, computed style,
// text) plus screenshots. Everything here is the same for both sites; what differs is the
// selector and the cookie that sets the theme.
import type { BrowserContext, ElementHandle, Page } from '@playwright/test'

import type {
	Pair,
	Scenario,
	Settings,
	SiteId,
	Step,
	Theme,
} from '../../site/oracle/types'

export interface Side {
	id: SiteId
	base: string
	/** Whose selectors and paths to use (FF's for the self and calibration runs). */
	as: SiteId
	/** CSS injected after load: the calibration's planted defects. */
	css?: string
	/** Awaited before every navigation: spaces out requests to a site that rate-limits. */
	throttle?: () => Promise<void>
	/** The panel settings the site loads with (theme comes per run). */
	settings: Settings
}

/** The site's firewall refused the page (Vercel answers 403 with `x-vercel-mitigated`). */
export class Blocked extends Error {}

interface Box {
	x: number
	y: number
	width: number
	height: number
}

export interface Measure {
	/** Matched and rendered (a box, not display:none / visibility:hidden / opacity 0). */
	present: boolean
	/** Why it is not: `unmatched`, `hidden`, `within <id> absent`. */
	absent?: string
	box?: Box
	text?: string
	style?: Record<string, string>
	crop?: string
}

export interface Capture {
	url: string
	screenshot: string
	measures: Record<string, Measure>
	errors: string[]
}

const FREEZE_CSS =
	'*,*::before,*::after{transition:none!important;caret-color:transparent!important}'

/** Viewport height per width: a phone, else a laptop screen. */
const heightFor = (width: number) => (width < 600 ? 844 : 900)

const cookiesFor = (as: SiteId, theme: Theme, settings: Settings) =>
	as === 'ff'
		? [
				{ name: 'ff_theme', value: theme },
				{ name: 'ff_shape', value: settings.shape },
				{ name: 'ff_size', value: settings.size },
			]
		: [
				{
					name: 'glaze-site',
					value: encodeURIComponent(
						new URLSearchParams({ mode: theme, ...settings }).toString(),
					),
				},
			]

const fill = (selector: string, vars: Record<string, string>) =>
	selector.replace(/\{(\w+)\}/g, (_, name: string) => {
		const value = vars[name]
		if (value === undefined)
			throw new Error(`selector ${selector}: no {${name}}`)
		return value
	})

async function freeze(page: Page) {
	await page.evaluate(async () => {
		for (const animation of document.getAnimations()) {
			const timing = animation.effect?.getComputedTiming()
			if (timing && timing.iterations === Infinity) animation.cancel()
			else
				try {
					animation.finish()
				} catch {
					animation.cancel()
				}
		}
		await new Promise((resolve) =>
			requestAnimationFrame(() => requestAnimationFrame(resolve)),
		)
	})
}

/** Waits out what reduced motion leaves (opacity fades, JS springs), then freezes again. */
async function settle(page: Page) {
	await freeze(page)
	await page.waitForTimeout(400)
	await freeze(page)
}

async function run(page: Page, step: Step) {
	if ('click' in step)
		await page.locator(step.click).first().click({ timeout: 10_000 })
	else if ('press' in step) await page.keyboard.press(step.press)
	else await page.locator(step.waitFor).first().waitFor({ timeout: 10_000 })
	await settle(page)
}

// Runs in the page: the element's box relative to `within` (or the viewport), its visible
// text, and its computed style normalized so two sites that write the same design in
// different CSS compare equal. Colors are composited the way they paint: a background over
// every ancestor's, text over the background behind it, to 8-bit sRGB on a canvas.
function measureInPage(el: Element, within: Element | null) {
	const rect = el.getBoundingClientRect()
	const origin = within ? within.getBoundingClientRect() : { x: 0, y: 0 }
	const round = (n: number) => Math.round(n * 100) / 100
	const present =
		rect.width > 0 &&
		rect.height > 0 &&
		el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
	const box = {
		x: round(rect.x - origin.x),
		y: round(rect.y - origin.y),
		width: round(rect.width),
		height: round(rect.height),
	}

	// The text and the element that paints it: the first visible, non-empty text node (FF
	// doubles labels with an invisible copy that reserves the bold width).
	let carrier: Element = el
	const parts: string[] = []
	const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const parent = node.parentElement
		if (!parent || !node.textContent?.trim()) continue
		if (
			!parent.checkVisibility({
				visibilityProperty: true,
				opacityProperty: true,
			})
		)
			continue
		if (parts.length === 0) carrier = parent
		parts.push(node.textContent.trim())
	}
	const text = parts.join(' ').replace(/\s+/g, ' ').slice(0, 160)

	const canvas = document.createElement('canvas')
	canvas.width = canvas.height = 1
	const ctx = canvas.getContext('2d', { willReadFrequently: true })!
	const paint = (layers: string[]) => {
		ctx.globalCompositeOperation = 'copy'
		ctx.fillStyle = '#ffffff'
		ctx.fillRect(0, 0, 1, 1)
		ctx.globalCompositeOperation = 'source-over'
		for (const layer of layers) {
			ctx.fillStyle = '#000000'
			ctx.fillStyle = layer
			ctx.fillRect(0, 0, 1, 1)
		}
		return ctx.getImageData(0, 0, 1, 1).data
	}
	const hex = (d: Uint8ClampedArray) =>
		`#${[d[0]!, d[1]!, d[2]!].map((v) => v.toString(16).padStart(2, '0')).join('')}`
	const behind = (node: Element) => {
		const layers: string[] = []
		for (let n: Element | null = node; n; n = n.parentElement)
			layers.unshift(getComputedStyle(n).backgroundColor)
		return layers
	}
	// A translucent color on its own (shadows): solved from its paint over black and white.
	const rgba = (color: string) => {
		const black = paint(['#000000', color])
		const white = paint([color])
		const alpha =
			1 -
			(white[0]! - black[0]! + white[1]! - black[1]! + white[2]! - black[2]!) /
				765
		if (alpha <= 0.004) return 'transparent'
		const channel = (i: number) => Math.min(255, Math.round(black[i]! / alpha))
		return `rgba(${channel(0)},${channel(1)},${channel(2)},${alpha.toFixed(2)})`
	}
	const COLOR =
		/(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*(?:\([^()]*\)[^()]*)*\)|#[0-9a-f]{3,8}\b|\btransparent\b|\bcurrentcolor\b/gi
	const collapse = (values: string[]) =>
		values.every((v) => v === values[0]) ? values[0]! : values.join(' ')

	const cs = getComputedStyle(el)
	const ts = getComputedStyle(carrier)
	const ground = behind(el)
	const variation = /"wght"\s+([\d.]+)/.exec(ts.fontVariationSettings)
	const family = ts.fontFamily
		.split(',')[0]!
		.trim()
		.replace(/^["']|["']$/g, '')
	const sides = ['top', 'right', 'bottom', 'left'] as const
	const border = collapse(
		sides.map((side) => {
			const width = cs.getPropertyValue(`border-${side}-width`)
			const style = cs.getPropertyValue(`border-${side}-style`)
			if (width === '0px' || style === 'none' || style === 'hidden')
				return 'none'
			return `${width} ${style} ${hex(paint([...ground, cs.getPropertyValue(`border-${side}-color`)]))}`
		}),
	)
	const image = cs.backgroundImage
	const style: Record<string, string> = {
		'font-family': family.toLowerCase().replace(/\s+variable$/, ''),
		'font-size': ts.fontSize,
		'font-weight': variation ? String(Number(variation[1])) : ts.fontWeight,
		'line-height': ts.lineHeight,
		'letter-spacing': ts.letterSpacing === 'normal' ? '0px' : ts.letterSpacing,
		color: hex(paint([...behind(carrier), ts.color])),
		background: hex(paint(ground)),
		'background-image':
			image === 'none' ? 'none' : image.startsWith('url') ? 'url' : 'gradient',
		border,
		radius: collapse(
			['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) =>
				cs.getPropertyValue(`border-${c}-radius`),
			),
		),
		padding: collapse(
			sides.map((side) => cs.getPropertyValue(`padding-${side}`)),
		),
		gap: collapse([cs.rowGap, cs.columnGap]),
		// Layers that paint nothing (Tailwind's empty ring slots) are dropped.
		shadow:
			cs.boxShadow
				.replace(COLOR, rgba)
				.split(/,(?![^(]*\))/)
				.map((layer) => layer.trim())
				.filter((layer) => layer !== 'none' && !layer.startsWith('transparent'))
				.join(', ') || 'none',
		opacity: cs.opacity,
	}
	return { present, box, text, style }
}

/** Loads `scenario` on one site and measures it. */
export async function capture(
	context: BrowserContext,
	side: Side,
	scenario: Scenario,
	pairs: Pair[],
	viewport: number,
	theme: Theme,
	dir: string,
): Promise<Capture> {
	const errors: string[] = []
	const base = new URL(side.base)
	await context.addCookies(
		cookiesFor(side.as, theme, side.settings).map((cookie) => ({
			...cookie,
			domain: base.hostname,
			path: '/',
		})),
	)
	const page = await context.newPage()
	await page.setViewportSize({ width: viewport, height: heightFor(viewport) })
	await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
	const path = scenario.path[side.as]
	const url = new URL(path, base).href
	try {
		await side.throttle?.()
		const response = await page.goto(url, {
			waitUntil: 'load',
			timeout: 60_000,
		})
		if (
			response?.status() === 403 &&
			(await response.headerValue('x-vercel-mitigated'))
		)
			throw new Blocked(
				`${url}: HTTP 403, refused by the site's firewall (x-vercel-mitigated)`,
			)
		if (!response || response.status() >= 400)
			errors.push(`${url}: HTTP ${response?.status()}`)
		await page
			.waitForLoadState('networkidle', { timeout: 15_000 })
			.catch(() => {})
		if (side.as === 'glaze')
			await page
				.waitForSelector('html[data-hydrated]', { timeout: 30_000 })
				.catch(() => errors.push(`${url}: never hydrated`))
		await page.evaluate(() => document.fonts.ready)
		await page.addStyleTag({ content: FREEZE_CSS + (side.css ?? '') })
		await page.mouse.move(viewport - 1, heightFor(viewport) - 1)
		await settle(page)
		for (const step of scenario.steps?.[side.as] ?? []) {
			try {
				await run(page, step)
			} catch (error) {
				errors.push(
					`step ${JSON.stringify(step)}: ${(error as Error).message.split('\n')[0]}`,
				)
			}
		}
		await page.mouse.move(viewport - 1, heightFor(viewport) - 1)
		await settle(page)

		const vars = { ...scenario.vars, path }
		const handles = new Map<string, ElementHandle<Element> | null>()
		const measures: Record<string, Measure> = {}
		const byId = new Map(pairs.map((pair) => [pair.id, pair]))
		for (const id of scenario.pairs) {
			const pair = byId.get(id)
			if (!pair) throw new Error(`scenario ${scenario.id}: no pair ${id}`)
			const selector = pair.sel[side.as]
			if (selector === null) {
				measures[id] = { present: false, absent: 'none declared' }
				handles.set(id, null)
				continue
			}
			let within: ElementHandle<Element> | null = null
			if (pair.within !== 'viewport') {
				within = handles.get(pair.within) ?? null
				if (!within || !measures[pair.within]?.present) {
					measures[id] = {
						present: false,
						absent: `within ${pair.within} absent`,
					}
					handles.set(id, null)
					continue
				}
			}
			const resolved = fill(selector, vars)
			const handle = await (within ?? page)
				.$(resolved)
				.catch((error: Error) => {
					errors.push(
						`${id}: selector ${resolved}: ${error.message.split('\n')[0]}`,
					)
					return null
				})
			handles.set(id, handle)
			if (!handle) {
				measures[id] = { present: false, absent: 'unmatched' }
				continue
			}
			const measured = await handle.evaluate(measureInPage, within)
			measures[id] = measured.present
				? measured
				: { ...measured, present: false, absent: 'hidden' }
		}

		const screenshot = `${dir}/${side.id}.png`
		await page.screenshot({
			path: screenshot,
			animations: 'disabled',
			caret: 'hide',
		})
		// The floating bar (region `mobile`, under 1280px) is fixed over the page. Its own
		// pairs are cropped first; then it is hidden, so a page element's crop shows the
		// element and not whatever part of the bar happens to float over it (the page above
		// runs to another length on each site, so the bar covers different content). The
		// bar is found by its pairs' selectors, whether or not the scenario measures it.
		const floating = (id: string) => id.split('.')[0] === 'mobile'
		const order = [
			...scenario.pairs.filter(floating),
			...scenario.pairs.filter((id) => !floating(id)),
		]
		const bar = pairs
			.filter((pair) => floating(pair.id) && pair.within === 'viewport')
			.map((pair) => pair.sel[side.as])
			.filter((sel): sel is string => sel !== null && !sel.includes('{'))
		let barHidden = false
		for (const id of order) {
			const measure = measures[id]!
			const handle = handles.get(id)
			if (!measure.present || !handle || byId.get(id)!.pixels === 'never')
				continue
			if (!barHidden && !floating(id)) {
				barHidden = true
				for (const selector of bar)
					for (const node of await page.$$(selector).catch(() => []))
						await node.evaluate((el) => {
							let host: Element = el
							for (let up: Element | null = el; up; up = up.parentElement)
								if (getComputedStyle(up).position === 'fixed') {
									host = up
									break
								}
							;(host as HTMLElement).style.setProperty(
								'visibility',
								'hidden',
								'important',
							)
						})
			}
			if (measure.box!.height > 2400 || measure.box!.width > 2400) continue
			const crop = `${dir}/${id}.${side.id}.png`
			await handle
				.screenshot({
					path: crop,
					animations: 'disabled',
					caret: 'hide',
					timeout: 10_000,
				})
				.then(() => (measure.crop = crop))
				.catch((error: Error) =>
					errors.push(`${id}: crop: ${error.message.split('\n')[0]}`),
				)
		}
		return { url, screenshot, measures, errors }
	} finally {
		await page.close()
	}
}
