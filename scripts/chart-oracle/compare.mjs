// Trace comparison for the chart oracle. A trace is one row per animation frame:
// { t, <probe>: [[x, y, w, h, opacity] | null, ...] } with boxes relative to the chart host.
// Rows are indexed by frame (input is synthesized per frame on both sides), so the whole trace is
// compared at one shared frame shift (at most `shift`): a part that lags another on one side only
// is a difference, not an offset to absorb. Tolerances come from `--self` runs (the reference
// against itself, which is near zero under the frame clock in run.mjs).

export const TOLERANCE = {
	/** Share of differing pixels in a settled frame (pixelmatch, AA ignored). Self runs measure 0; one
	 *  wrong 10px dot is about 0.03%. */
	pixelRatio: 0.0002,
	/** Root-mean-square position/size error of a visible part over the trace, CSS px. With the
	 *  frame clock the reference against itself measures 0, with a rare 1.7 on a fast sweep (a
	 *  dropped frame); a wrong spring or easing moves a part by tens of px over many frames. */
	rmsPx: 2,
	/** Largest single-frame position/size error, CSS px. */
	maxPx: 8,
	/** Largest opacity difference. */
	opacity: 0.12,
	/** Frames where a part is visible on one side only. */
	visibilityFrames: 3,
	/** Largest shared frame shift tried. */
	shift: 2,
}

const visible = (v) => Boolean(v) && v[4] > 0.02

function errors(a, b) {
	const cx = Math.abs(a[0] + a[2] / 2 - (b[0] + b[2] / 2))
	const cy = Math.abs(a[1] + a[3] / 2 - (b[1] + b[3] / 2))
	return Math.max(cx, cy, Math.abs(a[2] - b[2]), Math.abs(a[3] - b[3]))
}

/** Every part (probe and element index) seen on either side. */
function parts(ref, glaze, probes) {
	const out = []
	for (const probe of probes) {
		const count = Math.max(
			0,
			...ref.map((r) => r[probe]?.length ?? 0),
			...glaze.map((r) => r[probe]?.length ?? 0),
		)
		for (let i = 0; i < count; i++)
			out.push([probe, i, count > 1 ? `${probe}[${i}]` : probe])
	}
	return out
}

function scorePart(ref, glaze, probe, index, shift) {
	let sq = 0
	let n = 0
	let max = 0
	let opacity = 0
	let visibility = 0
	for (
		let i = Math.max(0, -shift);
		i < ref.length && i + shift < glaze.length;
		i++
	) {
		const a = ref[i][probe]?.[index]
		const b = glaze[i + shift][probe]?.[index]
		if (visible(a) !== visible(b)) {
			visibility++
			continue
		}
		if (!visible(a)) continue
		const e = errors(a, b)
		sq += e * e
		n++
		max = Math.max(max, e)
		opacity = Math.max(opacity, Math.abs(a[4] - b[4]))
	}
	return { rms: n ? Math.sqrt(sq / n) : 0, max, opacity, visibility, frames: n }
}

const failsPart = (r) =>
	r.rms > TOLERANCE.rmsPx ||
	r.max > TOLERANCE.maxPx ||
	r.opacity > TOLERANCE.opacity ||
	r.visibility > TOLERANCE.visibilityFrames

/** Detect a change in the reference before comparing trajectories. Ignore subpixel noise. */
export function referenceMoves(rows, probes) {
	return parts(rows, [], probes).some(([probe, index]) => {
		const first = rows[0]?.[probe]?.[index]
		return rows.some((row) => {
			const current = row[probe]?.[index]
			if (visible(first) !== visible(current)) return true
			return (
				visible(first) &&
				(errors(first, current) > 0.1 || Math.abs(first[4] - current[4]) > 0.01)
			)
		})
	})
}

/** Compares two traces of the same scenario step; `probes` are the probe names the step traces.
 *  `strict` (the step named its probes): each must show in the reference, else only one must. */
export function compareTraces(ref, glaze, probes, strict = false) {
	if (!ref?.length)
		return { ok: false, summary: 'empty reference trace', parts: {} }
	if (!glaze?.length) return { ok: false, summary: 'no glaze trace', parts: {} }
	const all = parts(ref, glaze, probes)
	const seen = new Set(
		all.filter(([p, i]) => ref.some((r) => visible(r[p]?.[i]))).map(([p]) => p),
	)
	const missing = probes.filter((p) => !seen.has(p))
	if (missing.length === probes.length || (strict && missing.length))
		return {
			ok: false,
			summary: `never visible in the reference: ${missing.join(', ')} (wrong probe or step)`,
			parts: {},
		}
	let best = null
	for (let shift = -TOLERANCE.shift; shift <= TOLERANCE.shift; shift++) {
		const scored = Object.fromEntries(
			all.map(([p, i, name]) => [name, scorePart(ref, glaze, p, i, shift)]),
		)
		const cost = Object.values(scored).reduce(
			(s, r) => s + r.rms + 20 * r.opacity + 3 * r.visibility,
			0,
		)
		if (!best || cost < best.cost) best = { shift, cost, scored }
	}
	const bad = Object.entries(best.scored)
		.filter(([, r]) => failsPart(r))
		.map(
			([name, r]) =>
				`${name} rms ${r.rms.toFixed(1)} max ${r.max.toFixed(1)} op ${r.opacity.toFixed(2)} vis ${r.visibility}`,
		)
	return {
		ok: bad.length === 0,
		summary: bad.join('; '),
		shift: best.shift,
		parts: best.scored,
		frames: Math.min(ref.length, glaze.length),
	}
}

/** Host contract: the data attributes and inline custom properties the CSS keys on, by name. */
export function compareHost(ref, glaze) {
	const missing = ref.filter((n) => !glaze.includes(n))
	const extra = glaze.filter((n) => !ref.includes(n))
	return { ok: missing.length === 0 && extra.length === 0, missing, extra }
}
