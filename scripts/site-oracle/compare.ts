// Judging side of the site design oracle: turns two captures of one scenario into checks
// (presence, geometry, style, text, pixels), each pass, fail, or declared by a deviation.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

import type { Deviation, Pair, Scenario, Theme } from '../../site/oracle/types'
import type { Capture, Measure } from './capture'

export const TOLERANCE = {
	/** Geometry, CSS px (the owner's ~1px: subpixel layout of the same design rounds apart). */
	px: 1,
	/** Per 8-bit sRGB channel after compositing: absorbs conversion between color notations
	 *  (oklch vs hex), far below the smallest step between two of FF's grays. */
	channel: 2,
	alpha: 0.02,
	/** pixelmatch's per-pixel color distance (its default), anti-aliased pixels ignored. */
	pixelThreshold: 0.1,
	/** Share of differing pixels in a crop. FF against itself measures 0 (`--calibrate`). */
	pixelRatio: 0.001,
}

type Status = 'pass' | 'fail' | 'declared'

export interface Check {
	scenario: string
	viewport: number
	theme: Theme
	pair: string
	region: string
	/** `presence`, `geometry.x`, `style.color`, `text`, `pixels`, … */
	check: string
	status: Status
	ff?: string
	glaze?: string
	note?: string
	/** The deviation's reason when declared. */
	reason?: string
	/** Crop files relative to the report, for pixel checks. */
	images?: { ff: string; glaze: string; diff: string }
}

/** Text properties, read from the element that paints the first text. */
const TYPOGRAPHY = new Set([
	'font-family',
	'font-size',
	'font-weight',
	'line-height',
	'letter-spacing',
	'color',
])

const COLOR = /#[0-9a-f]{6}\b|rgba\(\d+,\d+,\d+,[\d.]+\)/g

function parseColor(color: string): number[] {
	if (color.startsWith('#'))
		return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).concat(1)
	return color.slice(5, -1).split(',').map(Number)
}

/** Equal after normalization: the same text around the colors, the colors within tolerance. */
function sameStyle(a: string, b: string) {
	if (a === b) return true
	if (a.replace(COLOR, '§') !== b.replace(COLOR, '§')) return false
	const ca = a.match(COLOR) ?? []
	const cb = b.match(COLOR) ?? []
	return ca.every((color, i) => {
		const x = parseColor(color)
		const y = parseColor(cb[i]!)
		return (
			x.slice(0, 3).every((v, k) => Math.abs(v - y[k]!) <= TOLERANCE.channel) &&
			Math.abs(x[3]! - y[3]!) <= TOLERANCE.alpha
		)
	})
}

function load(file: string) {
	return PNG.sync.read(readFileSync(file))
}

/** Pads an image to w×h with a color no page paints, so a size mismatch counts as difference. */
function pad(png: PNG, w: number, h: number) {
	if (png.width === w && png.height === h) return png.data
	const out = Buffer.alloc(w * h * 4)
	for (let i = 0; i < out.length; i += 4) out.set([255, 0, 255, 255], i)
	for (let y = 0; y < png.height; y++)
		png.data.copy(out, y * w * 4, y * png.width * 4, (y + 1) * png.width * 4)
	return out
}

/** Pixel difference of two PNGs; writes the heatmap. Returns the share of differing pixels. */
export function diffImages(a: string, b: string, out: string) {
	const pa = load(a)
	const pb = load(b)
	const w = Math.max(pa.width, pb.width)
	const h = Math.max(pa.height, pb.height)
	const diff = new PNG({ width: w, height: h })
	const count = pixelmatch(pad(pa, w, h), pad(pb, w, h), diff.data, w, h, {
		threshold: TOLERANCE.pixelThreshold,
		includeAA: false,
		alpha: 0.25,
	})
	writeFileSync(out, PNG.sync.write(diff))
	return count / (w * h)
}

export function matchDeviation(
	deviations: Deviation[],
	check: Pick<Check, 'pair' | 'check' | 'scenario' | 'viewport' | 'theme'>,
) {
	return deviations.find(
		(d) =>
			d.pair === check.pair &&
			(check.check === d.check || check.check.startsWith(`${d.check}.`)) &&
			(!d.scenarios || d.scenarios.includes(check.scenario)) &&
			(!d.viewports || d.viewports.includes(check.viewport)) &&
			(!d.themes || d.themes.includes(check.theme)),
	)
}

const fmtBox = (m: Measure, key: 'x' | 'y' | 'width' | 'height') =>
	String(m.box![key])
const describe = (m: Measure) =>
	m.present ? 'present' : (m.absent ?? 'absent')

/** Every check of one scenario at one viewport and theme. */
export function compare(
	scenario: Scenario,
	pairs: Pair[],
	viewport: number,
	theme: Theme,
	ff: Capture,
	glaze: Capture,
	dir: string,
	rel: (file: string) => string,
	deviations: Deviation[],
): Check[] {
	const checks: Check[] = []
	const byId = new Map(pairs.map((pair) => [pair.id, pair]))
	const push = (
		pair: string,
		check: string,
		ok: boolean,
		extra: Partial<Check> = {},
	) => {
		const base = {
			scenario: scenario.id,
			viewport,
			theme,
			pair,
			region: pair.split('.')[0]!,
			check,
		}
		const deviation = ok ? undefined : matchDeviation(deviations, base)
		checks.push({
			...base,
			status: ok ? 'pass' : deviation ? 'declared' : 'fail',
			reason: deviation?.reason,
			...extra,
		})
	}

	for (const id of scenario.pairs) {
		const pair = byId.get(id)!
		const a = ff.measures[id]!
		const b = glaze.measures[id]!
		if (!a.present || !b.present) {
			// Both absent at this viewport (FF's rail under 1280px, say) is agreement.
			if (a.present !== b.present)
				push(id, a.present ? 'missing' : 'extra', false, {
					ff: describe(a),
					glaze: describe(b),
				})
			continue
		}
		push(id, 'presence', true)
		for (const key of ['x', 'y', 'width', 'height'] as const) {
			const delta = Math.abs(a.box![key] - b.box![key])
			push(id, `geometry.${key}`, delta <= TOLERANCE.px, {
				ff: fmtBox(a, key),
				glaze: fmtBox(b, key),
				note:
					delta > TOLERANCE.px
						? `Δ ${Math.round(delta * 100) / 100}px`
						: undefined,
			})
		}
		for (const [prop, value] of Object.entries(a.style!)) {
			if (pair.style === 'box' && TYPOGRAPHY.has(prop)) continue
			const other = b.style![prop]!
			push(id, `style.${prop}`, sameStyle(value, other), {
				ff: value,
				glaze: other,
			})
		}
		const sameText = a.text === b.text
		if (pair.text) push(id, 'text', sameText, { ff: a.text, glaze: b.text })
		const mode = pair.pixels ?? 'same-text'
		if (mode === 'never' || (mode === 'same-text' && !sameText)) continue
		if (!a.crop || !b.crop || !existsSync(a.crop) || !existsSync(b.crop))
			continue
		const out = `${dir}/${id}.diff.png`
		const ratio = diffImages(a.crop, b.crop, out)
		push(id, 'pixels', ratio <= TOLERANCE.pixelRatio, {
			ff: a.text,
			glaze: b.text,
			note: `${(ratio * 100).toFixed(2)}% of pixels differ`,
			images: { ff: rel(a.crop), glaze: rel(b.crop), diff: rel(out) },
		})
	}
	return checks
}
