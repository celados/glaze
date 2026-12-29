// Ported from bklit-tanstack-charts (MIT) migrated/charts/choropleth-chart.tsx at 9bdabac.
// Bklit ChoroplethChart on native primitives: geoShape marks (countries + optional graticule), host `data-hover` CSS dim plus an owned highlight svg, built-in tooltip, `motion()`.
// Parts live in choropleth/.
import type { JSX } from '@solidjs/web'

import { createMemo, createUniqueId, Show, untrack } from 'solid-js'

import type { ChildTable } from '../table'
import type { ChoroplethChartProps } from './choropleth-props'
import type { ProjectionHolder } from './focus'
import type {
	ChoroplethFeature,
	ChoroplethFeatureProps,
	ChoroplethGraticuleProps,
	ChoroplethTooltipData,
	ChoroplethTooltipProps,
	Margin,
} from './types'
import type { TransformMatrix } from './zoom'

import { Chart, chartMotionRenderer } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { useOverlayStore } from '../cartesian/focus-layer'
import { erase } from '../erased-types'
import { ResourceHost } from '../resource-host'
import { cssOf } from '../style'
import { joinClasses, propsFor } from '../table'
import { parseAspectRatio } from '../theme'
import { createDefinition } from './definition'
import { createLayerMotion, useEnterReveal } from './enter'
import { useFeatureHover } from './feature-hover'
import { createGeoGeometry } from './focus'
import { FEATURES_ID } from './projection'
import { ChoroplethTooltipBody } from './tooltip'
import { useWheelFocusClear } from './wheel'
import { identityMatrix, useGeoZoom, zoomStyle } from './zoom'

const DEFAULT_CENTER: [number, number] = [0, 20]
const DEFAULT_MARGIN: Margin = { bottom: 0, left: 0, right: 0, top: 0 }
const ZERO_ZOOM: TransformMatrix = identityMatrix()
const DEFAULT_FADED_OPACITY = 0.4
const RENDERER = chartMotionRenderer({ initial: 'always' })

/** Reactive chart state passed to `ChoroplethShell`'s `overlay` render function. */
export interface ChoroplethChartState {
	/** GeoJSON features drawn on the map. */
	readonly features: () => readonly ChoroplethFeature[]
	/** Resolved margins around the map in px. */
	readonly margin: () => Margin
	/** Current pan/zoom transform `{ k, x, y }`. */
	readonly zoomTransform: () => {
		readonly k: number
		readonly x: number
		readonly y: number
	}
	/** `true` while the user is dragging to pan the map. */
	readonly isDragging: () => boolean
	/** Index of the hovered/focused feature in `features()`, or `null`. */
	readonly hoveredFeatureIndex: () => number | null
	/** Hovered/focused GeoJSON feature, or `null`. */
	readonly hoveredFeature: () => ChoroplethFeature | null
	/** Hovered feature tooltip anchor and datum, or `null`. */
	readonly tooltipData: () => ChoroplethTooltipData | null
	/** Programmatically focuses a feature by index (`null` clears). */
	readonly setHoveredFeatureIndex: (index: number | null) => void
	/** Projects `[longitude, latitude]` into unzoomed SVG `[x, y]` coordinates, or `null` if unavailable. */
	readonly projectPoint: (coords: [number, number]) => [number, number] | null
	/** Unprojects unzoomed SVG `[x, y]` coordinates back to `[longitude, latitude]`, or `null` if unavailable. */
	readonly unprojectPoint: (point: [number, number]) => [number, number] | null
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface ChoroplethShellProps extends ChoroplethChartProps {
	/** Role -> props in paint order (choropleth/choropleth-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the map host with live accessors for projection, zoom and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: ChoroplethChartState) => JSX.Element
}

/**
 * Choropleth map shell: draws GeoJSON features with a Mercator projection, optional graticule,
 * hover dim with owned highlight path, optional pan/zoom, and tooltip.
 */
export function ChoroplethShell(props: ChoroplethShellProps) {
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}

	const idPrefix = `c${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const margin = createMemo<Margin>(() => ({
		...DEFAULT_MARGIN,
		...props.margin,
	}))
	const ratio = createMemo(() =>
		parseAspectRatio(props.aspectRatio ?? '16 / 9'),
	)
	const center = () => props.center ?? DEFAULT_CENTER
	const zoomEnabled = () => props.zoomEnabled ?? false
	const zoomMin = () => props.zoomMin ?? 0.5
	const zoomMax = () => props.zoomMax ?? 4
	const initialZoom = () => props.initialZoom ?? ZERO_ZOOM
	const animationDuration = () => props.animationDuration ?? 800
	const revealSignature = () => props.revealSignature ?? ''

	const featureConfig = createMemo(
		() => propsFor<ChoroplethFeatureProps>(props.table, 'choroplethFeature')[0],
	)
	const graticuleConfig = createMemo(
		() =>
			propsFor<ChoroplethGraticuleProps>(props.table, 'choroplethGraticule')[0],
	)
	const tooltipConfig = createMemo(
		() => propsFor<ChoroplethTooltipProps>(props.table, 'choroplethTooltip')[0],
	)
	const dim = () => featureConfig()?.fadedOpacity ?? DEFAULT_FADED_OPACITY

	const initZoom = untrack(initialZoom)
	const holder: ProjectionHolder = {
		projection: undefined,
		transform: {
			k: initZoom.scaleX,
			x: initZoom.translateX,
			y: initZoom.translateY,
		},
	}
	const geometry = createGeoGeometry(holder)
	const wheel = useWheelFocusClear()
	const { isDragging, transform } = useGeoZoom({
		enabled: zoomEnabled,
		holder,
		host: () => host,
		initial: initialZoom,
		max: zoomMax,
		min: zoomMin,
		onWheelZoom: wheel.onWheelZoom,
	})
	const { enterMotion, fadeVars } = useEnterReveal(() => host, {
		animationDuration,
		enterTransition: () => props.enterTransition,
		revealSignature,
	})

	const definition = createMemo(() =>
		createDefinition({
			center: center(),
			data: props.data,
			featureConfig: featureConfig(),
			geometry,
			graticuleConfig: graticuleConfig(),
			holder,
			layerMotion: createLayerMotion(enterMotion()),
			margin: margin(),
			patternPrefix: '',
			scale: props.scale,
			tooltipConfig: tooltipConfig(),
			translate: props.translate,
		}),
	)

	const { hoverStore, renderRef, isHeld, handleRender, handleFocusChange } =
		useFeatureHover({
			geometry,
			holder,
			hostRef,
			transform,
			zoomEnabled,
		})
	wheel.bind({ hoverStore, isHeld, renderRef })

	const hostStyle = createMemo((): JSX.CSSProperties => ({
		'aspect-ratio': String(ratio()),
		contain: 'layout style paint',
		cursor: zoomEnabled() ? 'grab' : undefined,
		overflow: 'hidden',
		position: 'relative',
		'touch-action': zoomEnabled() ? 'none' : undefined,
		width: '100%',
		...zoomStyle(initialZoom()),
		...fadeVars(),
		// bklit's hover dim of the features group (`fadedOpacity`), read by chart.css.
		'--gc-choro-dim': String(dim()),
		...cssOf(props.style),
	}))

	const look = chartLook()
	const setHoveredFeatureIndex = (index: number | null): void => {
		const rendered = renderRef.current
		if (!rendered) return
		if (index === null) {
			rendered.interaction.setControlledFocus(null)
			return
		}
		const point = rendered.scene.points.find(
			(candidate) =>
				candidate.markId === FEATURES_ID && candidate.datumIndex === index,
		)
		if (point) {
			rendered.interaction.setControlledFocus(point)
		}
	}
	const createChartState = (): ChoroplethChartState => {
		const hover = useOverlayStore({
			get: () => ({
				hovered: hoverStore.hovered,
				tooltip: hoverStore.tooltip,
			}),
			subscribe: hoverStore.subscribe,
		})
		return {
			features: () => props.data.features,
			margin,
			zoomTransform: transform,
			isDragging,
			hoveredFeatureIndex: () => hover().hovered,
			hoveredFeature: () => {
				const idx = hover().hovered
				return idx === null ? null : (props.data.features[idx] ?? null)
			},
			tooltipData: () => hover().tooltip,
			setHoveredFeatureIndex,
			projectPoint: (coords) => holder.projection?.(coords) ?? null,
			unprojectPoint: (point) => holder.projection?.invert?.(point) ?? null,
			host: () => host,
		}
	}

	return (
		<div
			class={joinClasses(look.class, props.class)}
			data-gc-chart="choropleth"
			data-gc-drag={isDragging() ? '' : undefined}
			data-slot="chart"
			ref={(el) => {
				host = el
			}}
			style={hostStyle()}
		>
			<Show when={featureConfig()?.patterns}>
				{(patterns) => (
					<ResourceHost idPrefix={idPrefix} resources={patterns()} />
				)}
			</Show>
			<Chart
				ariaDescription={props.ariaDescription}
				ariaLabel={props.ariaLabel ?? 'Choropleth chart'}
				aspectRatio={ratio()}
				definition={erase(definition())}
				idPrefix={idPrefix}
				onFocusChange={erase(handleFocusChange)}
				onRender={erase(handleRender)}
				renderer={RENDERER}
				renderTooltipBody={
					tooltipConfig()
						? (ctx) => (
								<ChoroplethTooltipBody
									config={tooltipConfig()}
									defaultBody={ctx.defaultBody}
									points={erase(ctx.points)}
								/>
							)
						: undefined
				}
			/>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}
