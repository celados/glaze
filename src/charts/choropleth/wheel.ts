// Ported from bklit-tanstack-charts (MIT) migrated/charts/choropleth/wheel.ts at 9bdabac.
import type { ChartRendererRenderContext } from '@tanstack/charts'

import { onCleanup } from 'solid-js'

import type { ChoroplethFeature, HoverStore } from './types'

import { FEATURES_ID } from './projection'

type RenderedChart = Pick<
	ChartRendererRenderContext<ChoroplethFeature, number, number>,
	'scene' | 'interaction'
>

interface WheelClearDeps {
	readonly hoverStore: HoverStore
	readonly renderRef: { readonly current: RenderedChart | null }
	readonly isHeld: () => boolean
}

interface WheelFocusClear {
	readonly onWheelZoom: (clientX: number, clientY: number) => void
	readonly bind: (deps: WheelClearDeps) => void
}

/** Wheel zoom moves the map under a resting pointer: bklit's mouseenter/leave hover stays while the path is still under it and clears once it slid away; the new path gets none.
 * After the transform paints, the pointer is hit-tested via the renderer's focus strategy: same feature keeps focus, else clears; keyboard-held focus stays. */
export const useWheelFocusClear = (): WheelFocusClear => {
	let clearFn: (clientX: number, clientY: number) => void = () => undefined
	let frame = 0
	const onWheelZoom = (clientX: number, clientY: number): void => {
		clearFn(clientX, clientY)
	}
	const bind = ({ hoverStore, renderRef, isHeld }: WheelClearDeps): void => {
		clearFn = (clientX, clientY): void => {
			if (hoverStore.hovered === null || isHeld()) {
				return
			}
			cancelAnimationFrame(frame)
			// One frame, so the transform has painted: bklit has no timer here, its path's onMouseLeave (choropleth-feature.tsx:90-91, :114-115,
			// :201-202) fires from the browser's own post-layout hit test once the zoom (choropleth-chart.tsx:435-447) slid the path from under the pointer.
			frame = requestAnimationFrame(() => {
				const interaction = renderRef.current?.interaction
				if (interaction === undefined || hoverStore.hovered === null) {
					return
				}
				const under = interaction.resolvePointer(clientX, clientY)
				if (
					under?.point.markId === FEATURES_ID &&
					under.point.datumIndex === hoverStore.hovered
				) {
					return
				}
				interaction.setControlledFocus(null, { source: 'pointer' })
			})
		}
	}
	onCleanup(() => {
		if (frame !== 0 && typeof cancelAnimationFrame === 'function') {
			cancelAnimationFrame(frame)
		}
	})
	return { bind, onWheelZoom }
}

export type { RenderedChart }
