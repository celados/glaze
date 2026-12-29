// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/live-edge.ts at 9bdabac.
import { onSettled } from 'solid-js'

import type { RowLayout } from './live-frame'
import type { GlideView } from './live-glide'

import {
	clearAttribute,
	clearVar,
	raiseAttribute,
	writeVar,
} from '../../motion/chart/host-write'
import { drawnValueAt } from './definition'

interface UseEdgeHoldArgs {
	readonly hostRef: { readonly current: HTMLDivElement | null }
	readonly focusRef: { readonly current: { readonly row: number | null } }
	readonly view: { readonly current: GlideView }
	readonly layoutRef: { readonly current: RowLayout }
	readonly boundsRef: { readonly current: { readonly left: number } }
}

// Gap: no native clock for the slide (UPSTREAM-GAPS #43), so the held marker's offset is stepped per frame from the slide's --gc-fxr (gap #45: identity dedupe).
// A keyboard-held row at the edge on a jump tick: the guide stays at max(edge, row's slid x) (live-line-chart.tsx:229-269); --gc-kex / --gc-key carry the marker (chart.css).
export function useEdgeHold({
	hostRef,
	focusRef,
	view: glideFrameRef,
	layoutRef,
	boundsRef,
}: UseEdgeHoldArgs): {
	holdEdge: () => void
	stopEdge: () => void
	edgeAtRef: { current: boolean }
} {
	const edgeRef = { current: 0 }
	const stopEdge = (): void => {
		const el = hostRef.current
		cancelAnimationFrame(edgeRef.current)
		edgeRef.current = 0
		clearAttribute(el, 'data-gc-kedge')
		clearVar(el, '--gc-kex')
		clearVar(el, '--gc-key')
	}
	// Whether the held guide sits at the edge: core re-reports the held point each tick as the row then at or left of the edge (liveFocus `group`),
	// which says nothing about where the guide was; it stays there until an arrow takes it back inside (rows only move left).
	const edgeAtRef = { current: false }
	const holdEdge = (): void => {
		const keep = edgeAtRef.current
		stopEdge()
		const el = hostRef.current
		const held = focusRef.current.row
		const { frame, top, height } = glideFrameRef.current
		if (!el || !frame || frame.seed || held === null) {
			edgeAtRef.current = false
			return
		}
		const g = layoutRef.current
		const pl = boundsRef.current.left
		const kx = g.left + (held - g.x0) * g.pxPerMs
		if (!frame.jump || !el.hasAttribute('data-gc-jump')) {
			// A rolling tick: the renderer carries the row and pins it (group); it ends this tick at the edge if its rest is left of it.
			edgeAtRef.current = kx < pl
			return
		}
		const pinned = keep && kx < pl
		if (!pinned && kx >= pl) {
			edgeAtRef.current = false
			return
		}
		const [y0, y1] = frame.yDomain
		const yAt = (x: number): number =>
			top +
			((y1 - drawnValueAt(frame.rows, g.x0 + (x - g.left) / (g.pxPerMs || 1))) *
				height) /
				(y1 - y0 || 1)
		const at = yAt(pl)
		const write = (): number => {
			const fxr =
				Number.parseFloat(getComputedStyle(el).getPropertyValue('--gc-fxr')) ||
				0
			const xv = pinned ? pl : Math.max(pl, kx + fxr)
			edgeAtRef.current = xv <= pl
			writeVar(el, '--gc-kex', (xv - pl).toFixed(2))
			writeVar(el, '--gc-key', (yAt(xv - fxr) - at).toFixed(2))
			return fxr
		}
		raiseAttribute(el, 'data-gc-kedge')
		write()
		const step = (): void => {
			if (write() === 0) {
				edgeRef.current = 0
				return
			}
			// Same per-frame step (UPSTREAM-GAPS #43).
			edgeRef.current = requestAnimationFrame(step)
		}
		// Steps the held marker per frame from the slide clock (UPSTREAM-GAPS #43; bklit rides the cursor, live-line-chart.tsx:229-269).
		edgeRef.current = requestAnimationFrame(step)
	}
	onSettled(() => {
		return stopEdge
	})
	return { holdEdge, stopEdge, edgeAtRef }
}
