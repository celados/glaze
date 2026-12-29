// Turns the paired captures of one page into findings: pixel diff of the page
// screenshots, invariants on the after side, and the metric diff of each
// matched target (popup placement, clipping, motion, hover highlight, tabs).
import { readFileSync, writeFileSync } from 'node:fs'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

export const defaultThresholds = {
	/** Share of the content area (union of non-background pixels) that differs. */
	pixelMajor: 0.3,
	pixelMinor: 0.03,
	/** Change of the popup's offset from its trigger, px (sum of |dx| and |dy|). */
	offsetMajor: 48,
	offsetMinor: 12,
	/** A non-modal popup further than this from its visible trigger, px. */
	farFromTrigger: 160,
	/** New overflow inside a popup beyond the before side's, px. */
	clip: 4,
	/** Below this share of words in common, the page's content was rewritten. */
	sameText: 0.6,
}

/** Share of distinct words the two texts have in common (Jaccard). */
function textSimilarity(a = '', b = '') {
	const words = (s) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
	const wa = words(a)
	const wb = words(b)
	if (!wa.size && !wb.size) return 1
	let common = 0
	for (const w of wa) if (wb.has(w)) common++
	return common / (wa.size + wb.size - common)
}

/** Pad a PNG to `width`×`height` with the image's top-left pixel. */
function pad(png, width, height) {
	if (png.width === width && png.height === height) return png.data
	const out = Buffer.alloc(width * height * 4)
	const fill = png.data.subarray(0, 4)
	for (let i = 0; i < width * height; i++) fill.copy(out, i * 4)
	for (let y = 0; y < png.height; y++)
		png.data.copy(
			out,
			y * width * 4,
			y * png.width * 4,
			(y + 1) * png.width * 4,
		)
	return out
}

/** Bounding box of the pixels that differ from the top-left (background) pixel. */
function contentBox(data, width, height) {
	let x0 = width
	let y0 = height
	let x1 = -1
	let y1 = -1
	const r = data[0]
	const g = data[1]
	const b = data[2]
	for (let y = 0; y < height; y += 2)
		for (let x = 0; x < width; x += 2) {
			const i = (y * width + x) * 4
			if (
				Math.abs(data[i] - r) +
					Math.abs(data[i + 1] - g) +
					Math.abs(data[i + 2] - b) >
				24
			) {
				if (x < x0) x0 = x
				if (x > x1) x1 = x
				if (y < y0) y0 = y
				if (y > y1) y1 = y
			}
		}
	return x1 < 0 ? null : { x0, y0, x1, y1 }
}

/**
 * Pixel-diff two page screenshots. The ratio is relative to the union of the
 * content boxes, so a small story on a large canvas is not diluted.
 */
export function pixelDiff(beforePath, afterPath, diffPath) {
	const a = PNG.sync.read(readFileSync(beforePath))
	const b = PNG.sync.read(readFileSync(afterPath))
	const width = Math.max(a.width, b.width)
	const height = Math.max(a.height, b.height)
	const da = pad(a, width, height)
	const db = pad(b, width, height)
	const diff = new PNG({ width, height })
	const pixels = pixelmatch(da, db, diff.data, width, height, {
		threshold: 0.1,
		diffMask: true,
	})
	writeFileSync(diffPath, PNG.sync.write(diff))
	const boxes = [
		contentBox(da, width, height),
		contentBox(db, width, height),
	].filter(Boolean)
	const area = boxes.length
		? (Math.max(...boxes.map((x) => x.x1)) -
				Math.min(...boxes.map((x) => x.x0)) +
				2) *
			(Math.max(...boxes.map((x) => x.y1)) -
				Math.min(...boxes.map((x) => x.y0)) +
				2)
		: width * height
	return { pixels, ratio: Math.min(1, pixels / Math.max(area, 1)), area }
}

const moved = (m) => !!m && (m.animCount > 0 || m.sampledChanging > 0)
const motionText = (m) =>
	m
		? `${m.animCount} animation(s)${
				m.anims?.length
					? ` [${m.anims
							.slice(0, 3)
							.map((a) => a.key)
							.join(', ')}]`
					: ''
			}, ${m.sampledChanging} element(s) changing over ${m.frames} frames`
		: 'none'

/**
 * Findings for one captured page pair.
 *
 * @param {any} result
 * @param {typeof defaultThresholds} t
 */
export function findingsFor(result, t) {
	const out = []
	const where = {
		page: result.page.label,
		pageKey: result.page.key,
		viewport: result.viewport.name,
	}
	const add = (severity, kind, symptom, size, extra = {}) =>
		out.push({ severity, kind, symptom, size, ...where, ...extra })
	const { before, after } = result.sides
	if (result.error) {
		add('major', 'load', `page failed: ${result.error}`, 1, {
			images: { before: before?.shots?.pageJpg, after: after?.shots?.pageJpg },
		})
		return out
	}
	const pageImages = {
		before: before.shots.pageJpg,
		after: after.shots.pageJpg,
		diff: result.pixel?.diff,
	}

	// Page pixels.
	if (result.pixel) {
		const { ratio } = result.pixel
		// A page whose text changed (a rewritten story, new copy) is not a
		// visual regression of the same content: at most minor.
		const same = textSimilarity(before.text, after.text)
		const rewritten = same < t.sameText
		let severity =
			ratio >= t.pixelMajor ? 'major' : ratio >= t.pixelMinor ? 'minor' : null
		if (severity === 'major' && rewritten) severity = 'minor'
		if (severity)
			add(
				severity,
				'pixel',
				`page differs on ${(ratio * 100).toFixed(1)}% of its content area${rewritten ? ` (text changed: ${Math.round(same * 100)}% shared)` : ''}`,
				ratio,
				{
					metrics: {
						...result.pixel,
						textShared: Math.round(same * 100) / 100,
					},
					images: pageImages,
				},
			)
	}

	// Invariants (after side; also present before ⇒ minor, it is not a regression).
	const varsBefore = new Set(before.invariants.undefinedVars.map((v) => v.name))
	for (const v of after.invariants.undefinedVars) {
		const old = varsBefore.has(v.name)
		add(
			old ? 'minor' : 'major',
			'invariant',
			`${v.name} is referenced without fallback but not defined${old ? ' (also before)' : ''}`,
			0.9,
			{
				metrics: v,
				images: pageImages,
			},
		)
	}
	if (after.invariants.classnameCount > 0)
		add(
			'major',
			'invariant',
			`${after.invariants.classnameCount} element(s) carry a literal classname attribute`,
			0.95,
			{
				metrics: { elements: after.invariants.classnameAttrs },
				images: pageImages,
			},
		)
	const logNames = {
		pageErrors: 'page errors',
		consoleErrors: 'console errors',
		diagnostics: 'Solid diagnostics',
		httpErrors: 'failed requests',
	}
	for (const field of Object.keys(logNames)) {
		const old = new Set(before.log[field] ?? [])
		const fresh = [
			...new Set((after.log[field] ?? []).filter((m) => !old.has(m))),
		]
		if (fresh.length)
			add(
				'major',
				'invariant',
				`new ${logNames[field]}: ${fresh[0]}${fresh.length > 1 ? ` (+${fresh.length - 1})` : ''}`,
				0.8 + Math.min(fresh.length, 10) / 100,
				{
					metrics: { messages: fresh.slice(0, 8) },
					images: pageImages,
				},
			)
	}

	// Horizontal overflow, at load or after any interaction (after side).
	const wide = after.overflow
	if (wide) {
		const was = before.overflow
		const regression = !was || wide.width > was.width + 1
		add(
			regression ? 'major' : 'minor',
			'overflow',
			`page scrolls sideways: ${wide.width}px wide in a ${wide.viewport}px viewport (${wide.at})${wide.widest ? `; widest: ${wide.widest}` : ''}${wide.fixedOffscreen?.length ? `; fixed off screen: ${wide.fixedOffscreen.join(', ')}` : ''}${regression ? '' : ' (also before)'}`,
			Math.min(1, 0.85 + (wide.width - wide.viewport) / 2000),
			{ metrics: { before: was, after: wide }, images: pageImages },
		)
	}

	// Targets.
	for (const pair of result.targets) {
		const rb = pair.results.before
		const ra = pair.results.after
		const target = `${pair.after.kind} ${pair.after.role} "${pair.after.name}"${pair.by === 'order' ? ` (paired by order with "${pair.before.name}")` : ''}`
		const tAdd = (severity, kind, symptom, size, metrics, images) =>
			add(severity, kind, symptom, size, { target, metrics, images })
		if (!rb || !ra) continue
		if (ra.error && !rb.error) {
			tAdd(
				'minor',
				'interaction',
				`interaction failed after: ${ra.error}`,
				0.1,
				{ before: rb, after: ra.error },
				pageImages,
			)
			continue
		}
		if (rb.error || ra.skipped) continue
		if (pair.after.kind === 'popup') {
			popupFindings(rb, ra, tAdd, t, {
				before: before.shots.pageJpg,
				after: after.shots.pageJpg,
			})
			// One level of nesting: the popups the popup's items open.
			const nb = rb.open?.nested ?? []
			const na = ra.open?.nested ?? []
			for (const nested of matchByName(nb, na))
				popupFindings(
					nested.before.result,
					nested.after.result,
					(severity, kind, symptom, size, metrics, images) =>
						add(severity, kind, symptom, size, {
							target: `${target} › ${nested.after.role} "${nested.after.name}"${nested.by === 'order' ? ` (paired by order with "${nested.before.name}")` : ''}`,
							metrics,
							images,
						}),
					t,
					{ before: ra.open?.shot, after: ra.open?.shot },
				)
		} else if (pair.after.kind === 'hover') {
			const images = { before: rb.shot, after: ra.shot }
			const metrics = { before: hoverPick(rb), after: hoverPick(ra) }
			if (rb.highlight && !ra.highlight)
				tAdd(
					'major',
					'hover',
					`hover highlight lost on ${pair.after.rowRole} rows`,
					0.9,
					metrics,
					images,
				)
			else if (rb.glide && !ra.glide)
				tAdd(
					'major',
					'motion',
					`fluid hover lost: the highlight no longer slides between ${pair.after.rowRole} rows`,
					0.8,
					metrics,
					images,
				)
			else if (rb.animated && !ra.animated && ra.highlight)
				tAdd(
					'major',
					'motion',
					`hover highlight no longer animates on ${pair.after.rowRole} rows`,
					0.75,
					metrics,
					images,
				)
		} else if (pair.after.kind === 'tabs') {
			const images = { before: rb.shot, after: ra.shot }
			const metrics = { before: hoverPick(rb), after: hoverPick(ra) }
			if (rb.highlight && !ra.highlight)
				tAdd(
					'major',
					'tabs',
					'selecting a tab no longer changes the tab list (indicator/highlight)',
					0.9,
					metrics,
					images,
				)
			else if (rb.animated && !ra.animated)
				tAdd(
					'major',
					'motion',
					'tab change no longer animates (indicator)',
					0.8,
					metrics,
					images,
				)
		}
	}
	return out
}

const pick = (o) => ({
	describe: o.describe,
	disclosure: o.disclosure,
	rect: o.rect,
	trigger: o.triggerRect,
	side: o.side,
	gap: o.gap,
	dx: o.dx,
	dy: o.dy,
	inViewport: o.inViewport,
	clip: o.clip,
	motion: motionText(o.motion),
})
const hoverPick = (r) => ({
	highlight: r.highlight,
	glide: r.glide,
	animated: r.animated,
	changed: (r.rows ?? [r]).flatMap((x) => x?.changed ?? []).slice(0, 6),
	motion: motionText(
		(r.rows ?? [r]).find((x) => x?.motion?.animCount)?.motion ?? r.motion,
	),
})

/** The findings of one popup pair: opening, placement, clipping, motion, rows, exit. */
function popupFindings(rb, ra, tAdd, t, fallback) {
	if (!rb || !ra || rb.error || ra.error || ra.skipped) return
	const ob = rb.open
	const oa = ra.open
	const images = {
		before: ob?.shot ?? fallback.before,
		after: oa?.shot ?? fallback.after,
	}
	if (ob?.found && !oa?.found) {
		tAdd(
			'major',
			'popup',
			`${ob.disclosure ? 'content' : 'popup'} no longer opens (before: ${ob.describe})`,
			1,
			{ before: ob },
			images,
		)
		return
	}
	if (!ob?.found || !oa?.found) return
	const metrics = {
		before: pick(ob),
		after: pick(oa),
		exitBefore: rb.close && {
			closed: rb.close.closed,
			goneAtMs: rb.close.goneAtMs,
			motion: motionText(rb.close.motion),
		},
		exitAfter: ra.close && {
			closed: ra.close.closed,
			goneAtMs: ra.close.goneAtMs,
			motion: motionText(ra.close.motion),
		},
	}
	if (!oa.disclosure) {
		if (oa.atOrigin && !ob.atOrigin)
			tAdd(
				'major',
				'placement',
				`popup sits at the page origin (${oa.rect.x},${oa.rect.y}) instead of beside its trigger`,
				1,
				metrics,
				images,
			)
		else if (
			!oa.modal &&
			oa.triggerVisible &&
			oa.gap > t.farFromTrigger &&
			!(ob.gap > t.farFromTrigger)
		)
			tAdd(
				'major',
				'placement',
				`popup is ${oa.gap}px from its trigger (before ${ob.gap}px)`,
				Math.min(1, oa.gap / 500),
				metrics,
				images,
			)
		else if (!ob.disclosure && ob.side !== oa.side && !(ob.modal && oa.modal))
			tAdd(
				'major',
				'placement',
				`popup side changed: ${ob.side} → ${oa.side}`,
				0.7,
				metrics,
				images,
			)
		else if (!oa.modal && !ob.modal) {
			const delta = placementDelta(ob, oa)
			if (delta > t.offsetMajor)
				tAdd(
					'major',
					'placement',
					`popup offset from trigger changed by ${delta}px`,
					Math.min(1, delta / 300),
					metrics,
					images,
				)
			else if (delta > t.offsetMinor)
				tAdd(
					'minor',
					'placement',
					`popup offset from trigger changed by ${delta}px`,
					delta / 300,
					metrics,
					images,
				)
		}
		if (ob.inViewport && !oa.inViewport)
			tAdd(
				'major',
				'placement',
				'popup leaves the viewport',
				0.8,
				metrics,
				images,
			)
	}
	if (oa.clip.amount > ob.clip.amount + t.clip)
		tAdd(
			'major',
			'clipping',
			`popup content clipped/scrolls by ${oa.clip.amount}px (before ${ob.clip.amount}px): ${oa.clip.where.join('; ')}`,
			Math.min(1, oa.clip.amount / 200),
			metrics,
			images,
		)
	if (moved(ob.motion) && !moved(oa.motion))
		tAdd(
			'major',
			'motion',
			`open animation lost (before: ${motionText(ob.motion)})`,
			0.9,
			metrics,
			images,
		)
	if (ob.rows && oa.rows) {
		const rowImages = { before: ob.rows.shot, after: oa.rows.shot }
		const rowMetrics = {
			before: hoverPick(ob.rows),
			after: hoverPick(oa.rows),
		}
		if (ob.rows.highlight && !oa.rows.highlight)
			tAdd(
				'major',
				'hover',
				`hover highlight lost on ${oa.rows.role} rows inside the popup`,
				0.9,
				rowMetrics,
				rowImages,
			)
		else if (ob.rows.glide && !oa.rows.glide)
			tAdd(
				'major',
				'motion',
				`fluid hover lost inside the popup: the highlight no longer slides between ${oa.rows.role} rows`,
				0.8,
				rowMetrics,
				rowImages,
			)
		else if (ob.rows.animated && !oa.rows.animated && oa.rows.highlight)
			tAdd(
				'major',
				'motion',
				`hover highlight inside the popup no longer animates (${oa.rows.role} rows)`,
				0.75,
				rowMetrics,
				rowImages,
			)
	}
	if (rb.close && ra.close) {
		if (rb.close.closed && !ra.close.closed)
			tAdd(
				'major',
				'popup',
				`${oa.disclosure ? 'content' : 'popup'} does not close (${oa.disclosure ? 'trigger click' : 'Escape'})`,
				0.85,
				metrics,
				images,
			)
		// Exit motion is compared only when both sides confirm the popup left.
		else if (
			rb.close.closed &&
			ra.close.closed &&
			moved(rb.close.motion) &&
			!moved(ra.close.motion)
		)
			tAdd(
				'major',
				'motion',
				`exit animation lost (before: ${motionText(rb.close.motion)})`,
				0.85,
				metrics,
				images,
			)
	}
}

/**
 * How far a popup moved against its anchor: the change of the gap on the side
 * facing it plus the change of the cross-axis edge it aligns to (the one
 * nearest the anchor's on the before side). A popup that only grows away from
 * its anchor (taller, on `side=top`) moves neither.
 */
function placementDelta(ob, oa) {
	if (ob.facing && oa.facing && ob.side === oa.side && ob.side !== 'overlap') {
		const edge = ['start', 'end', 'center'].reduce((best, k) =>
			Math.abs(ob.facing.align[k]) < Math.abs(ob.facing.align[best]) ? k : best,
		)
		return (
			Math.abs(oa.facing.gap - ob.facing.gap) +
			Math.abs(oa.facing.align[edge] - ob.facing.align[edge])
		)
	}
	return Math.abs(oa.dx - ob.dx) + Math.abs(oa.dy - ob.dy)
}

/** Pair two lists by role + name, then what is left by order. */
function matchByName(left, right) {
	const pairs = []
	const rest = [...right]
	const unpaired = []
	for (const l of left) {
		const j = rest.findIndex((r) => r.role === l.role && r.name === l.name)
		if (j >= 0)
			pairs.push({ before: l, after: rest.splice(j, 1)[0], by: 'name' })
		else unpaired.push(l)
	}
	for (const l of unpaired)
		if (rest.length) pairs.push({ before: l, after: rest.shift(), by: 'order' })
	return pairs
}
