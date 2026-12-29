// Ground pairs (docs/color-regions.md, "Ink pairs, generated with a contrast
// proof"): per brand scale and mode, the colors a region on the brand's tint or
// solid color stands on and writes with, each measured with WCAG 2 contrast.
// `groundPairs` throws when a pair misses its bound, so a scale that cannot
// carry a readable ground never ships. Used by scripts/generate-scales.mjs for
// the stock brands and by the `palette` CLI for any color.

/** The bounds each pair is proven against (WCAG 2 contrast ratio). */
export const groundBounds = {
	onSolid: 4.5,
	onSolidMuted: 4.5,
	onTint: 7,
	onTintMuted: 4.5,
	primaryOnSolid: 4.5,
}

/**
 * How far a solid region's surfaces move `solid` toward `solidShade`: `card`,
 * `muted` and `accent` opaque (OKLab), `hover` / `active` as translucent shade
 * over the ground. Moving away from the ink only raises its contrast; the
 * proof measures the farthest of each kind anyway.
 */
export const solidShifts = { card: 0.08, muted: 0.12, active: 0.16 }

/**
 * A primary fill under the pointer (OKLab), mapped in
 * src/styles/regions.stylex.ts. On a tint region the fill is `solid` with
 * `onSolid` on it: hovered and pressed, `solid` moves toward `solidShade` by
 * `hover` / `pressed`, away from the label. On a solid region the fill is the
 * ink (`onSolid`), and the label `solid` moved toward `solidShade` by `label`:
 * hovered and pressed, the ink moves toward `solid` by `hover` / `pressed`. A
 * label left at `solid` could not take that: the ink reads on `solid` at as
 * little as 4.50:1.
 */
export const primaryShifts = { hover: 0.08, pressed: 0.16, label: 0.16 }

/**
 * An opaque hex color, `#rgb`, `#rrggbb` or `#rrggbbff`, to 0–1 sRGB channels.
 * A translucent one (`#rgba`, `#rrggbbaa` below `ff`) throws: its contrast
 * depends on what is behind it, which no ratio here measures.
 */
export function parseHex(hex) {
	const h = /^#([0-9a-f]{3}|[0-9a-f]{6}(?:ff)?)$/i.exec(hex)?.[1]
	if (!h) throw new Error(`not an opaque hex color: ${hex}`)
	const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
	return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
}

const toLinear = (c) =>
	c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const fromLinear = (c) =>
	c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055

/** WCAG 2 relative luminance of an opaque hex color. */
function luminance(hex) {
	const [r, g, b] = parseHex(hex).map(toLinear)
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2 contrast ratio of two opaque hex colors (1–21). */
export function contrast(a, b) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

function toOklab(hex) {
	const [r, g, b] = parseHex(hex).map(toLinear)
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	]
}

function fromOklab([L, a, b]) {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
	const rgb = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]
	return `#${rgb
		.map((c) =>
			Math.round(Math.min(1, Math.max(0, fromLinear(c))) * 255)
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')}`
}

/** `from` moved toward `to` by `t` (0–1) in OKLab, as an opaque hex. */
export function mix(from, to, t) {
	const a = toOklab(from)
	const b = toOklab(to)
	return fromOklab(a.map((v, i) => v + (b[i] - v) * t))
}

/**
 * The farthest `from` moves toward `to` (in 1/1000 steps of OKLab) while it
 * keeps `bound` against `ground`, measured on the rounded hex.
 */
function farthest(from, to, ground, bound) {
	let best = from
	for (let i = 1; i <= 1000; i++) {
		const next = mix(from, to, i / 1000)
		if (contrast(next, ground) < bound) break
		best = next
	}
	return best
}

/** `color` at `alpha` composited over the opaque `ground` (sRGB), as hex. */
export function over(color, alpha, ground) {
	const a = parseHex(color)
	const b = parseHex(ground)
	return `#${a
		.map((c, i) =>
			Math.round((c * alpha + b[i] * (1 - alpha)) * 255)
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')}`
}

/** `nearest` against every ground at once: the first mix that reads on all. */
function nearestOnAll(from, to, grounds, bound) {
	for (let i = 0; i <= 1000; i++) {
		const next = mix(from, to, i / 1000)
		if (grounds.every((ground) => contrast(next, ground) >= bound)) return next
	}
	return to
}

export class GroundError extends Error {}

/**
 * The ground pairs of one mode of a brand scale (`step1`…`step12`, opaque hex),
 * with the measured ratios. `name` labels the error.
 *
 * - `solid`: the first of steps 9, 10, 11 that carries an ink at ≥ 4.5:1;
 *   `onSolid`: that ink, the first of white, step 12, step 1 that does;
 *   `onSolidMuted`: `onSolid` moved toward `solid` as far as 4.5:1 allows;
 *   `solidShade`: black under a light ink, white under a dark one. Both inks
 *   are measured on `solid` and on the solid region's surfaces (`solid`
 *   shifted toward the shade, `solidShifts`).
 * - A primary fill, hovered and pressed (`primaryShifts`): on a tint region
 *   `onSolid` on `solid` shifted toward the shade; on a solid region the
 *   shifted label on the ink shifted toward `solid` (`primaryOnSolid`).
 * - `tint`: step 3; `onTint`: step 12 (≥ 7:1, and ≥ 3:1 as the fill of a
 *   mark, with `tint` on it); `onTintMuted`: step 11, moved toward step 12
 *   until it reaches 4.5:1 on `tint` and on step 4 (the region's `muted`).
 */
export function groundPairs(scale, name = 'scale') {
	// Every ground and ink candidate is a step (or white): each must be opaque.
	const step = (n) => {
		const value = scale[`step${n}`]
		if (!value) throw new GroundError(`${name}: missing step${n}`)
		try {
			parseHex(value)
		} catch {
			throw new GroundError(`${name}: step${n} is not opaque: ${value}`)
		}
		return value.toLowerCase().slice(0, 7)
	}
	const inks = ['#ffffff', step(12), step(1)]
	let solid
	let onSolid
	let solidStep
	for (const n of [9, 10, 11]) {
		const ink = inks.find((c) => contrast(c, step(n)) >= groundBounds.onSolid)
		if (ink) {
			solid = step(n)
			onSolid = ink
			solidStep = n
			break
		}
	}
	if (!solid)
		throw new GroundError(
			`${name}: no step of 9–11 carries white, step 12 or step 1 at ${groundBounds.onSolid}:1`,
		)
	const tint = step(3)
	// The darker of the tint's two text grounds: step 3 and step 4 (`muted`).
	const tintGrounds = [tint, step(4)]
	const solidShade =
		contrast(onSolid, '#000000') > contrast(onSolid, '#ffffff')
			? '#000000'
			: '#ffffff'
	const onSolidMuted = farthest(
		onSolid,
		solid,
		solid,
		groundBounds.onSolidMuted,
	)
	const pairs = {
		solid,
		onSolid,
		onSolidMuted,
		solidShade,
		tint,
		onTint: step(12),
		onTintMuted: nearestOnAll(
			step(11),
			step(12),
			tintGrounds,
			groundBounds.onTintMuted,
		),
	}
	// The solid color, a solid region's surfaces and a tint region's primary
	// fill at rest, hovered and pressed: `onSolid` reads on all.
	const solidGrounds = [
		solid,
		mix(solid, solidShade, solidShifts.card),
		mix(solid, solidShade, solidShifts.muted),
		over(solidShade, solidShifts.active, solid),
		mix(solid, solidShade, primaryShifts.hover),
		mix(solid, solidShade, primaryShifts.pressed),
	]
	// A solid region's primary: its label on the ink at rest, hovered, pressed.
	const primaryLabel = mix(solid, solidShade, primaryShifts.label)
	const primaryFills = [
		onSolid,
		mix(onSolid, solid, primaryShifts.hover),
		mix(onSolid, solid, primaryShifts.pressed),
	]
	const least = (ink, grounds) =>
		Math.min(...grounds.map((ground) => contrast(ink, ground)))
	const ratios = {
		onSolid: least(onSolid, solidGrounds),
		onSolidMuted: least(onSolidMuted, solidGrounds),
		onTint: least(pairs.onTint, tintGrounds),
		onTintMuted: least(pairs.onTintMuted, tintGrounds),
		primaryOnSolid: least(primaryLabel, primaryFills),
	}
	const misses = Object.entries(groundBounds)
		.filter(([key, bound]) => ratios[key] < bound)
		.map(([key, bound]) => `${key} ${ratios[key].toFixed(2)} < ${bound}`)
	if (misses.length)
		throw new GroundError(
			`${name}: ground pairs miss their bound: ${misses.join(', ')}`,
		)
	return { pairs, ratios, solidStep }
}
