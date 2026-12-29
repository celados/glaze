// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/use-brush.ts at 9bdabac.
// The controlled range selector of the cartesian shell: the accepted / live ranges, and the change handler that reports bklit's selection.
import { createMemo, createSignal, untrack } from 'solid-js'

import type { ChildTable } from '../table'
import type { PlotSnapshot } from './plot-size'
import type { Row } from './series'

import { toDate } from './series'

interface BrushRangeValue {
	start: Date
	end: Date
}

type BrushChangeType = 'preview' | 'commit' | 'cancel'

interface BrushProps {
	selectionPattern?: { color?: string }
	blurPx?: number
	fadeOuterEdges?: boolean
	initialSelection?: BrushRangeValue | null
	onSelectionChange?: (s: BrushRangeValue | null) => void
}

interface BrushInput {
	readonly table: () => ChildTable
	readonly data: () => readonly Row[]
	readonly xDataKey: () => string
	/** The plot the latest draw published; read when a gesture reports, so no size is known at render. */
	readonly plot: () => PlotSnapshot | null
}

interface BrushState {
	readonly brushProps: () => BrushProps | undefined
	/** The strip's definition input; undefined without a brush. */
	readonly brush: () =>
		| {
				range: BrushRangeValue
				color: string | undefined
				onChange: (range: BrushRangeValue, type: BrushChangeType) => void
		  }
		| undefined
	readonly brushCollapsed: () => boolean
	readonly shownRange: () => BrushRangeValue
}

interface Snapshot {
	readonly full: BrushRangeValue
	readonly accepted: BrushRangeValue | null
	readonly live: BrushRangeValue | null
	readonly initial: BrushRangeValue | null
}

const sameRange = (a: BrushRangeValue | null, b: BrushRangeValue | null) =>
	a === b ||
	(a !== null &&
		b !== null &&
		a.start.getTime() === b.start.getTime() &&
		a.end.getTime() === b.end.getTime())

export function createBrush({
	table,
	data,
	xDataKey,
	plot,
}: BrushInput): BrushState {
	// SAFETY: the child table is keyed by role and untyped; the "brush" entry carries a brush's props.
	const brushProps = createMemo(
		() => table().get('brush')?.[0] as BrushProps | undefined,
	)
	// Last selection committed to the layout (undefined: none yet, the initial selection stands; null: full extent).
	let reported: BrushRangeValue | null | undefined
	const fullRange = createMemo(() => {
		const key = xDataKey()
		const times = data().map((row) => toDate(row[key]).getTime())
		return {
			start: new Date(Math.min(...times)),
			end: new Date(Math.max(...times)),
		}
	})
	// The strip's definition input is the last ACCEPTED range (commit, or the initial/full extent); previews drive only `live` (host vars + reported selection)
	// and never reach the definition (TanStack interactions guide: controlled brush). A new extent (data swap) resets to the fresh initial selection.
	const [state, setState] = createSignal<Snapshot>((prev) => {
		const full = fullRange()
		if (prev === undefined || !sameRange(prev.full, full)) {
			reported = undefined
			return {
				full,
				accepted: null,
				live: null,
				// `initialSelection` is mount-only (visx initialBrushPosition): read when the extent changes, never tracked.
				initial: untrack(() => brushProps()?.initialSelection ?? null),
			}
		}
		return prev
	})
	const accepted = createMemo(() => state().accepted)
	const initial = createMemo(() => state().initial)
	const live = createMemo(() => state().live)
	const acceptedRange = createMemo(() => accepted() ?? initial() ?? fullRange())
	const onChange = (range: BrushRangeValue, type: BrushChangeType): void => {
		const props = untrack(brushProps)
		if (!props) {
			return
		}
		if (type === 'cancel') {
			// Escape: back to the accepted range (the native control restores itself), and the main chart back to what it showed before the gesture.
			setState((s) => ({ ...s, live: null }))
			props.onSelectionChange?.(
				reported === undefined ? untrack(initial) : reported,
			)
			return
		}
		setState((s) => ({ ...s, live: range }))
		// bklit boundsToSelection: start == end (a click outside the selection) is null, which resets to the full extent.
		const snapshot = plot()
		const spanMs = snapshot
			? new Date(snapshot.built.domains.x[1]).getTime() -
				new Date(snapshot.built.domains.x[0]).getTime()
			: 0
		const innerPx = snapshot?.size.innerWidth ?? 0
		const widthPx =
			spanMs > 0
				? ((range.end.getTime() - range.start.getTime()) / spanMs) * innerPx
				: 0
		// The controlled range stays raw (no feedback drift); the committed selection is what visx's getDomainFromExtent
		// hands bklit: the dragged rect widened by SAFE_PIXEL (2px) per side, unclamped.
		const padMs = (spanMs / innerPx) * 2
		const out =
			widthPx >= 1
				? {
						start: new Date(range.start.getTime() - padMs),
						end: new Date(range.end.getTime() + padMs),
					}
				: null
		if (type === 'commit') {
			reported = out
			setState((s) =>
				sameRange(s.accepted, range) ? s : { ...s, accepted: range },
			)
		}
		props.onSelectionChange?.(out)
	}
	const brush = createMemo(() =>
		brushProps() === undefined
			? undefined
			: {
					range: acceptedRange(),
					color: brushProps()?.selectionPattern?.color,
					onChange,
				},
	)
	const liveRange = createMemo(() => live() ?? acceptedRange())
	// A click outside collapses the native range at the click point (so the next drag starts a NEW brush anywhere), while
	// the overlays keep showing bklit's full extent.
	const brushCollapsed = createMemo(
		() => liveRange().end.getTime() - liveRange().start.getTime() <= 0,
	)
	const shownRange = createMemo(() =>
		brushCollapsed() ? fullRange() : liveRange(),
	)
	return { brushProps, brush, brushCollapsed, shownRange }
}
