// Overlay plumbing for chart shells: zero-overhead external stores that only bridge into
// Solid signals when a shell's `overlay` render function is mounted, plus `PlotOverlay`
// for drawing custom SVG in plot-space coordinates.
import type { JSX } from '@solidjs/web'

import { isServer } from '@solidjs/web'
import { createSignal, onCleanup } from 'solid-js'

import type { ChartMargin } from '../theme'

import { cssOf } from '../style'

/** Minimal subscribable store bridged into a Solid accessor only inside a mounted `overlay`. */
interface OverlayStore<T> {
	readonly get: () => T
	readonly set: (next: T) => void
	readonly subscribe: (listener: () => void) => () => void
}

/** Creates an external store that notifies listeners only when `equals(prev, next)` is false. */
export function createOverlayStore<T>(
	initial: T,
	equals: (prev: T, next: T) => boolean = Object.is,
): OverlayStore<T> {
	let value = initial
	const listeners = new Set<() => void>()
	return {
		get: () => value,
		set: (next) => {
			if (equals(value, next)) return
			value = next
			for (const listener of listeners) {
				listener()
			}
		},
		subscribe: (listener) => {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
	}
}

/** Subscribes to an external store as a Solid accessor (only active while the enclosing owner lives). */
export function useOverlayStore<T>(store: {
	readonly get: () => T
	readonly subscribe: (listener: () => void) => () => void
}): () => T {
	const [version, setVersion] = createSignal(0)
	// The server renders one snapshot and never writes: each read takes the store's value as it stands.
	if (!isServer) {
		const unsub = store.subscribe(() => {
			setVersion((v) => v + 1)
		})
		onCleanup(unsub)
	}
	return () => {
		version()
		return store.get()
	}
}

const PLOT_OVERLAY_STYLE = cssOf({
	position: 'absolute',
	inset: 0,
	width: '100%',
	height: '100%',
	overflow: 'visible',
	pointerEvents: 'none',
})

/** Props for `PlotOverlay`. */
export interface PlotOverlayProps {
	/** Resolved chart margins used to translate the inner `<g>` to the plot origin. */
	readonly margin: Readonly<ChartMargin>
	/** Custom SVG marks drawn in plot-space coordinates `(0..innerWidth, 0..innerHeight)`. */
	readonly children?: JSX.Element
}

/**
 * Plot-space SVG overlay positioned over a chart container (`pointer-events: none`).
 * Use inside a family shell's `overlay` render function to draw custom SVG marks aligned with the plot scales.
 */
export function PlotOverlay(props: PlotOverlayProps): JSX.Element {
	return (
		<svg aria-hidden="true" data-gc-slot="" style={PLOT_OVERLAY_STYLE}>
			<g transform={`translate(${props.margin.left},${props.margin.top})`}>
				{props.children}
			</g>
		</svg>
	)
}
