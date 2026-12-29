/**
 * Per-`LightboxZoom` context, ported from ramka's `lightbox-zoom-context.tsx`.
 * The root-level bridge (`publishActiveZoom`, `activeZoom()`) lives in
 * `context.ts`.
 *
 * The value is an object of getters over the Zoom's signals, so a consumer
 * that reads `zoom.canZoomIn` inside JSX or an effect tracks just that read.
 */
import { createContext, useContext } from 'solid-js'

interface ZoomState {
	/** Current zoom level (1 = no zoom). */
	zoom: number
	/** Maximum zoom level for the current content. */
	maxZoom: number
	/** Horizontal pan offset in content-space pixels. */
	offsetX: number
	/** Vertical pan offset in content-space pixels. */
	offsetY: number
	/** Whether zoom-in is available. */
	canZoomIn: boolean
	/** Whether zoom-out is available. */
	canZoomOut: boolean
}

interface ZoomActions {
	zoomIn: () => void
	zoomOut: () => void
	/** Zoom to an exact level, optionally anchored at (dx, dy) from center. */
	zoomTo: (
		target: number,
		options?: { rapid?: boolean; dx?: number; dy?: number },
	) => void
	/** Reset zoom to minZoom (default 1). */
	reset: (rapid?: boolean) => void
	/** Pan by the given deltas (content-space px, positive = move content left/up). */
	changeOffsets: (dx: number, dy: number) => void
}

export type ZoomContextValue = ZoomState & ZoomActions

export const ZoomContext = createContext<ZoomContextValue | null>(null)

export function useZoomContext(): ZoomContextValue {
	const context = useOptionalZoomContext()
	if (!context) {
		throw new Error(
			'Lightbox zoom components must be used within a Lightbox.Zoom',
		)
	}
	return context
}

export function useOptionalZoomContext(): ZoomContextValue | null {
	return useContext(ZoomContext)
}
