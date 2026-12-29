// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/size/use-fluid-width.ts at 9bdabac.
// First width on bklit's chain, then followed by the host's own observer. Pie, ring and heatmap build pixel geometry from the width before mounting
// (annular hit targets and centre in the definition, grow outlines and the centre overlay outside it), so TanStack's host cannot size them
// (pie-chart.tsx buildPieDefinition `targets`, ring-chart.tsx `center`, heatmap/chart.tsx computeMetrics). Rule: TanStack-native host sizing only
// brings a first-layout paint; a measure of our own would be a generic React optimisation, so these mount on the ParentSize chain instead.
import { createEffect, createMemo, createSignal } from 'solid-js'

import { observeParentSize } from './parent-size-arm'
import { observeResize } from './use-resize-box'

/** Width the pie and ring charts assume until the first measure. */
export const INITIAL_WIDTH_PX = 320

interface FluidWidthOptions {
	/** Width used until the first measure. */
	readonly initialWidth: number
	/** Smallest width change that is applied. */
	readonly epsilon: number
	/** False for fixed-size charts: nothing is measured and `ready` is true from the start. */
	readonly enabled?: () => boolean
	/** Called as the width becomes ready, before the signals flip (the entrance clock stamp). */
	readonly onReady?: () => void
}

interface FluidWidth {
	readonly width: () => number
	readonly ready: () => boolean
}

/** The width of `host`: bklit's first delivery (observer, then one frame), then the host's own observer. */
export const useFluidWidth = (
	host: () => HTMLElement | undefined,
	options: FluidWidthOptions,
): FluidWidth => {
	const { initialWidth, epsilon, onReady } = options
	const enabled = createMemo(options.enabled ?? (() => true))
	const [width, setWidth] = createSignal(initialWidth)
	const [ready, setReady] = createSignal(false)
	let latest = initialWidth
	const apply = (next: number): void => {
		if (
			Number.isFinite(next) &&
			next > 0 &&
			Math.abs(latest - next) > epsilon
		) {
			latest = next
			setWidth(next)
		}
	}
	createEffect(enabled, (measured) => {
		if (!measured) {
			setReady(false)
			return undefined
		}
		const el = host()
		if (el === undefined) return undefined
		let stop = (): void => undefined
		// The first width is ParentSize's: the first ResizeObserver delivery, then one frame (@visx/responsive useParentSize.js:44-58; debounce 10 ms, `leading: true`).
		const cancelFirst = observeParentSize(el, (first) => {
			onReady?.()
			if (first > 0) {
				latest = first
				setWidth(first)
			}
			setReady(true)
			stop = observeResize(el, (entry) => {
				apply(entry?.contentRect.width ?? 0)
			})
		})
		return () => {
			cancelFirst()
			stop()
		}
	})
	return { ready: () => !enabled() || ready(), width }
}
