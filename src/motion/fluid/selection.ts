// Selected backgrounds for Fluid lists (FF registry/default/hooks/use-merge-split.tsx
// and the dropdown's single selected background). Contiguous checked rows share
// one block; when one row bridges two runs their inner edges glide to the
// bridge's midpoint and swap to one block, and deselecting a middle row snaps
// into two abutting halves that glide apart.
//
// FF expresses the choreography as successive React renders (render → layout
// effect → passive effect) through AnimatePresence. `createSelectionLayer`
// replays the same render sequence against the DOM: a key missing from a
// render exits, one that returns before its exit finished is resurrected and
// animates from where it is, and an unchanged target keeps its spring.

import { animate, type AnimationPlaybackControls } from 'motion'

import type { ItemRect } from './fluid-hover-controller'

import { applyLayerStyle, type LayerStyle } from './layer'
import { fluidSpring } from './springs'

type Radii = [number, number, number, number]
type Rect = { top: number; left: number; width: number; height: number }

type SelBlock = Rect & {
	key: string
	radii: Radii
	/** Skip the spring (the zero-shift swap, the split snap-in). */
	instant: boolean
	/** Drop without the fade (absorbed half at the swap). */
	exitInstant: boolean
	/** Trail the corner straightening (merge converge). */
	delayCorners: boolean
	cornerDelay?: number
	opacity?: number
	/** Where a freshly mounted block animates from. */
	enterFrom?: { top: number; height: number; radii: Radii }
}

type Run = { start: number; end: number; id: number }

// spring.moderate (critically damped) so converging edges meet exactly. On a
// merge the inner corners trail by `cornerDelay`.
const mergeSpring = fluidSpring.moderate
const cornerDelay = 0.07
// A boundary resolves on a timer (merge → swap to one block; split → drop).
const convergeMs = (mergeSpring.duration + cornerDelay) * 1000 + 80
const splitMs = mergeSpring.duration * 1000 + 80

/** Groups checked indices into runs whose ids survive across updates. */
export function createRunTracker() {
	let previous = new Map<number, number>()
	let counter = 0
	/**
	 * `breaks`: rows that never join the run above them (a group boundary), so a
	 * mixed menu's checked runs do not merge across a separator, label or another
	 * radio group. FF's own checkedIndex/checkedIndices modes pass none and must
	 * keep merging by index alone.
	 */
	return (checked: readonly number[], breaks?: readonly number[]): Run[] => {
		const runs: { start: number; end: number }[] = []
		for (const index of [...checked].sort((a, b) => a - b)) {
			const last = runs[runs.length - 1]
			if (last && index === last.end + 1 && !breaks?.includes(index))
				last.end = index
			else runs.push({ start: index, end: index })
		}
		const used = new Set<number>()
		const next = new Map<number, number>()
		const result = runs.map((run) => {
			let id: number | null = null
			for (let i = run.start; i <= run.end; i++) {
				const prior = previous.get(i)
				if (prior !== undefined && !used.has(prior)) {
					id = prior
					break
				}
			}
			const stable = id ?? ++counter
			used.add(stable)
			for (let i = run.start; i <= run.end; i++) next.set(i, stable)
			return { ...run, id: stable }
		})
		previous = next
		return result
	}
}

type Boundary = {
	tid: number
	kind: 'merge' | 'split'
	survivorId: number
	otherId: number
	gapIndex: number
	phase: 'converge' | 'commit' | 'splitIn' | 'diverge'
}

function bridgePair(outer: Run, runs: readonly Run[]) {
	const inside = runs
		.filter((r) => r.start >= outer.start && r.end <= outer.end)
		.sort((a, b) => a.start - b.start)
	if (inside.length !== 2) return null
	const [up, lo] = inside as [Run, Run]
	return lo.start === up.end + 2 ? { up, lo, gap: up.end + 1 } : null
}

/**
 * The merge/split state machine (FF useMergeSplitBlocks). `select` returns the
 * renders FF commits for one selection change, in order; `onRender` receives
 * the later, timer-driven ones.
 */
export function createMergeSplit(
	radius: () => number,
	onRender: (blocks: SelBlock[]) => void,
) {
	let boundaries: Boundary[] = []
	let previousRuns: Run[] = []
	let runs: Run[] = []
	let rects: readonly ItemRect[] = []
	let tid = 0
	const timers = new Map<number, ReturnType<typeof setTimeout>>()

	const rectOf = (start: number, end: number): Rect | null => {
		const s = rects[start]
		const e = rects[end]
		if (!s || !e) return null
		return {
			top: s.top,
			left: Math.min(s.left, e.left),
			width: Math.max(s.width, e.width),
			height: e.top + e.height - s.top,
		}
	}

	const build = (): SelBlock[] => {
		const R = radius()
		const blocks: SelBlock[] = []
		for (const run of runs) {
			const r = rectOf(run.start, run.end)
			if (r)
				blocks.push({
					key: `sel-${run.id}`,
					...r,
					radii: [R, R, R, R],
					instant: false,
					exitInstant: false,
					delayCorners: false,
				})
		}
		const byId = new Map(blocks.map((b) => [b.key, b]))
		for (const b of boundaries) {
			const gap = rects[b.gapIndex]
			const sv = byId.get(`sel-${b.survivorId}`)
			if (!gap || !sv) continue
			const midY = gap.top + gap.height / 2
			if (b.kind === 'merge') {
				if (b.phase === 'commit') {
					sv.instant = true
					blocks.push({
						key: `sel-${b.otherId}`,
						top: midY,
						left: sv.left,
						width: sv.width,
						height: sv.top + sv.height - midY,
						radii: [0, 0, R, R],
						instant: true,
						exitInstant: true,
						delayCorners: false,
						opacity: 0,
					})
					continue
				}
				const mergeCornerDelay = Math.min(
					cornerDelay + 0.03,
					Math.max(
						cornerDelay,
						cornerDelay + (midY / Math.max(gap.height, 1)) * 0.002,
					),
				)
				const bottom = sv.top + sv.height
				sv.height = midY - sv.top
				sv.radii = [R, R, 0, 0]
				sv.delayCorners = true
				sv.cornerDelay = mergeCornerDelay
				blocks.push({
					key: `sel-${b.otherId}`,
					top: midY,
					left: sv.left,
					width: sv.width,
					height: bottom - midY,
					radii: [0, 0, R, R],
					enterFrom: { top: midY, height: bottom - midY, radii: [R, R, R, R] },
					instant: false,
					exitInstant: true,
					delayCorners: true,
					cornerDelay: mergeCornerDelay,
				})
			} else if (b.phase === 'splitIn') {
				const lo = byId.get(`sel-${b.otherId}`)
				if (!lo) continue
				const bottom = lo.top + lo.height
				sv.height = midY - sv.top
				sv.radii = [R, R, 0, 0]
				sv.instant = true
				lo.top = midY
				lo.height = bottom - midY
				lo.radii = [0, 0, R, R]
				lo.instant = true
				lo.enterFrom = { top: midY, height: bottom - midY, radii: [0, 0, R, R] }
			}
		}
		// Split safety net: pin a fresh split at the seam on its first render.
		for (const p of previousRuns) {
			const c = bridgePair(p, runs)
			const gap = c && rects[c.gap]
			if (!c || !gap) continue
			const midY = gap.top + gap.height / 2
			const up = byId.get(`sel-${c.up.id}`)
			const lo = byId.get(`sel-${c.lo.id}`)
			if (!up || !lo) continue
			const bottom = lo.top + lo.height
			up.height = midY - up.top
			up.radii = [R, R, 0, 0]
			up.instant = true
			lo.top = midY
			lo.height = bottom - midY
			lo.radii = [0, 0, R, R]
			lo.instant = true
			lo.enterFrom = { top: midY, height: bottom - midY, radii: [0, 0, R, R] }
		}
		return blocks
	}

	// The follow-up render: a fresh split diverges, a committed merge drops.
	const settle = (): SelBlock[] | null => {
		if (!boundaries.some((b) => b.phase === 'splitIn' || b.phase === 'commit'))
			return null
		boundaries = boundaries.flatMap((b) =>
			b.phase === 'commit'
				? []
				: [
						{
							...b,
							phase: b.phase === 'splitIn' ? ('diverge' as const) : b.phase,
						},
					],
		)
		return build()
	}

	const stillValid = (b: Boundary) =>
		b.kind === 'merge'
			? runs.some(
					(c) =>
						c.id === b.survivorId && b.gapIndex > c.start && b.gapIndex < c.end,
				)
			: runs.some((c) => c.id === b.survivorId && c.end === b.gapIndex - 1) &&
				runs.some((c) => c.id === b.otherId && c.start === b.gapIndex + 1)

	const resolve = (b: Boundary) => {
		timers.delete(b.tid)
		if (!boundaries.some((x) => x.tid === b.tid)) return
		boundaries = boundaries.flatMap((x) =>
			x.tid !== b.tid
				? [x]
				: x.kind === 'merge'
					? [{ ...x, phase: 'commit' as const }]
					: [],
		)
		onRender(build())
		const next = settle()
		if (next) onRender(next)
	}

	return {
		/** A selection change: the renders FF commits before the next paint. */
		select(nextRuns: Run[], nextRects: readonly ItemRect[]): SelBlock[][] {
			const sigChanged =
				nextRuns.map((g) => `${g.id}:${g.start}-${g.end}`).join('|') !==
				runs.map((g) => `${g.id}:${g.start}-${g.end}`).join('|')
			runs = nextRuns
			rects = nextRects
			const renders = [build()]
			if (!sigChanged) return renders
			// Layout effect: detect merges/splits against the previous runs.
			const found: Boundary[] = []
			for (const c of runs) {
				const p = bridgePair(c, previousRuns)
				if (p && (c.id === p.up.id || c.id === p.lo.id))
					found.push({
						tid: ++tid,
						kind: 'merge',
						survivorId: c.id,
						otherId: c.id === p.up.id ? p.lo.id : p.up.id,
						gapIndex: p.gap,
						phase: 'converge',
					})
			}
			for (const p of previousRuns) {
				const c = bridgePair(p, runs)
				if (c)
					found.push({
						tid: ++tid,
						kind: 'split',
						survivorId: c.up.id,
						otherId: c.lo.id,
						gapIndex: c.gap,
						phase: 'splitIn',
					})
			}
			previousRuns = runs.map((r) => ({ ...r }))
			for (const b of found)
				timers.set(
					b.tid,
					setTimeout(
						() => resolve(b),
						b.kind === 'merge' ? convergeMs : splitMs,
					),
				)
			for (const b of boundaries) {
				if (stillValid(b)) continue
				const timer = timers.get(b.tid)
				if (timer !== undefined) {
					clearTimeout(timer)
					timers.delete(b.tid)
				}
			}
			boundaries = [...boundaries.filter(stillValid), ...found]
			renders.push(build())
			const next = settle()
			if (next) renders.push(next)
			return renders
		},
		/** Rows moved (measurement): same boundaries, new geometry. */
		measure(nextRects: readonly ItemRect[]) {
			rects = nextRects
			return build()
		},
		destroy() {
			timers.forEach(clearTimeout)
			timers.clear()
		},
	}
}

type Layer = {
	element: HTMLElement
	target: Record<string, number>
	animation?: AnimationPlaybackControls
	exiting?: AnimationPlaybackControls
}

const radiusKeys = [
	'borderTopLeftRadius',
	'borderTopRightRadius',
	'borderBottomRightRadius',
	'borderBottomLeftRadius',
] as const

/**
 * Renders SelBlocks (FF SelectionBackgrounds) into `container`, before the
 * rows. Each `render` call is one React render of AnimatePresence.
 */
export function createSelectionLayer(container: HTMLElement, look: LayerStyle) {
	const layers = new Map<string, Layer>()

	const values = (b: SelBlock) => {
		const out: Record<string, number> = {
			top: b.top,
			left: b.left,
			width: b.width,
			height: b.height,
			opacity: b.opacity ?? 1,
		}
		radiusKeys.forEach((key, i) => (out[key] = b.radii[i]!))
		return out
	}
	const write = (element: HTMLElement, target: Record<string, number>) => {
		for (const [key, value] of Object.entries(target))
			(element.style as unknown as Record<string, string>)[key] =
				key === 'opacity' ? String(value) : `${value}px`
	}

	const render = (blocks: readonly SelBlock[]) => {
		const keys = new Set(blocks.map((b) => b.key))
		for (const b of blocks) {
			const target = values(b)
			const corner = b.delayCorners
				? { ...mergeSpring, delay: b.cornerDelay ?? cornerDelay }
				: mergeSpring
			const transition = b.instant
				? { duration: 0 }
				: {
						...mergeSpring,
						...Object.fromEntries(radiusKeys.map((key) => [key, corner])),
						opacity: { duration: 0.08 },
					}
			let layer = layers.get(b.key)
			if (!layer) {
				const element = document.createElement('div')
				applyLayerStyle(element, look)
				element.setAttribute('aria-hidden', 'true')
				element.setAttribute('data-fluid-layer', '')
				element.setAttribute('data-fluid-selection', '')
				// Selection blocks paint under the hover highlight, in the order
				// FF renders them: translucent blocks that overlap at a corner
				// (a split's two halves) blend differently in the other order.
				const later = blocks
					.slice(blocks.indexOf(b) + 1)
					.map((next) => layers.get(next.key)?.element)
					.find((existing) => existing?.isConnected)
				container.insertBefore(
					element,
					later ??
						container.querySelector(':scope > :not([data-fluid-selection])'),
				)
				if (b.enterFrom) {
					const from: Record<string, number> = {
						...target,
						top: b.enterFrom.top,
						height: b.enterFrom.height,
					}
					radiusKeys.forEach((key, i) => (from[key] = b.enterFrom!.radii[i]!))
					write(element, from)
					layer = { element, target: from }
				} else {
					write(element, target)
					layer = { element, target }
					layers.set(b.key, layer)
					continue
				}
				layers.set(b.key, layer)
			}
			const resurrected = layer.exiting !== undefined
			layer.exiting?.stop()
			layer.exiting = undefined
			layer.element.removeAttribute('data-fluid-exiting')
			const changed = Object.keys(target).filter(
				(key) => resurrected || layer!.target[key] !== target[key],
			)
			layer.target = target
			if (!changed.length) continue
			layer.animation = animate(
				layer.element,
				Object.fromEntries(changed.map((key) => [key, target[key]])),
				transition,
			)
		}
		for (const [key, layer] of layers) {
			if (keys.has(key) || layer.exiting) continue
			const block = layer
			const exitInstant = block.element.dataset.exitInstant === ''
			block.element.setAttribute('data-fluid-exiting', '')
			block.exiting = animate(
				block.element,
				{ opacity: 0 },
				exitInstant ? { duration: 0 } : mergeSpring.exit,
			)
			void block.exiting.finished.then(() => {
				if (layers.get(key) !== block || !block.exiting) return
				block.element.remove()
				layers.delete(key)
			})
		}
		for (const b of blocks)
			layers
				.get(b.key)!
				.element.toggleAttribute('data-exit-instant', b.exitInstant)
	}

	return {
		render,
		destroy() {
			for (const layer of layers.values()) {
				layer.animation?.stop()
				layer.exiting?.stop()
				layer.element.remove()
			}
			layers.clear()
		},
	}
}

/**
 * The single-selection background (FF dropdown `checkedRect`): no initial
 * animation, moderate spring between rows, a quick fade out when cleared.
 */
export function createCheckedBackground(
	container: HTMLElement,
	look: LayerStyle,
) {
	const layer = createSelectionLayer(container, look)
	return {
		update(rect: ItemRect | null, radius: number, instant = false) {
			layer.render(
				rect
					? [
							{
								key: 'checked',
								...rect,
								radii: [radius, radius, radius, radius],
								instant,
								exitInstant: false,
								delayCorners: false,
							},
						]
					: [],
			)
		},
		destroy: layer.destroy,
	}
}
