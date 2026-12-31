// Ported from bklit-tanstack-charts (MIT) migrated/charts/ring-chart.tsx at 9bdabac.
// Bklit RingChart on native radialArc marks (track + progress per ring) inside polar(); the entrance is a CSS track expand plus a progress sweep on its own layer (ring/progress-layer.ts).
// Plain svg renderer: every mark is `motion: false` (CSS track entrance, progress layer sweep), so the motion renderer had nothing to drive.
// Custom: a per-ring arc generator (ring/arc.ts) and the NumberFlow center island; focus is the native annulus strategy via onFocusChange.
// The migration read its ring and center options from `Ring` / `RingCenter` children; a Glaze chart builds the table from data props (ring/ring-table.ts).
import type { JSX } from '@solidjs/web'
import type { DomChartDefinition } from '@tanstack/charts'

import { defineChart } from '@tanstack/charts/scene'
import { createMemo, createUniqueId, Show } from 'solid-js'

import type { EntranceOrigin } from '../../motion/chart/entrance-origin'
import type { ChartPoint } from '../../primitives/chart'
import type { RenderStart } from '../entrance/entrance-align'
import type { AnyInteraction } from '../erased-types'
import type { AnnulusTarget, HoverSource } from '../polar/polar-hover'
import type { ChildTable } from '../table'
import type { RingArcRow } from './arc'
import type {
	RingCenterProps,
	RingChildConfig,
	RingData,
	RingProps,
} from './model'
import type { ProgressLayerOptions } from './progress-layer'
import type { RingChartProps } from './ring-props'

import { Chart, polar, radialArc } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { alignEntrance } from '../entrance/entrance-align'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { CHART_PALETTE } from '../palette'
import { PolarCenter } from '../polar/center-shell'
import { measureNoText } from '../polar/measure-no-text'
import { MAX_INDEX } from '../polar/polar-dim'
import {
	createAnnularFocus,
	useHoverIndex,
	useHostHoverAttr,
	usePolarHover,
} from '../polar/polar-hover'
import { INITIAL_WIDTH_PX, useFluidWidth } from '../size/use-fluid-width'
import { useIsClient } from '../size/use-is-client'
import { cssOf } from '../style'
import { propsFor } from '../table'
import { useTapFocus } from '../touch-focus'
import { ringArcGenerator } from './arc'
import { ringEntranceVars } from './entrance-css'
import { defaultRingColors } from './model'
import { createProgressLayer } from './progress-layer'
import { liveRingScale, springRings } from './ring-springs'

// The track scale is a CSS animation; bklit's is a JS-driven motion value, so it takes motion's `motion` origin (motion/chart/entrance-origin.ts).
const RING_ENTRANCE_ORIGINS = {
	'gc-ring-in': 'motion',
} as const satisfies Readonly<Record<string, EntranceOrigin>>

const ringIndexOf = (datum: Readonly<RingArcRow>): number => datum.ringIndex
const RING_BACKGROUND = 'var(--gc-border)'
const RING_INSET_PX = 8
const MIN_RING_SIZE_PX = 10
const HIT_SLACK_PX = 0
const MIN_PROGRESS = 0.001

const CENTER_OVERLAY_STYLE = cssOf({
	alignItems: 'center',
	display: 'flex',
	inset: 0,
	justifyContent: 'center',
	pointerEvents: 'none',
	position: 'absolute',
})

interface BuildRingDefinitionOptions {
	readonly rows: readonly RingArcRow[]
	readonly fit: number
	readonly size: number
	/** Read at pointer time only (never rebuilds the definition): the hovered ring and the rings pushed out scale, so their hit areas do too. */
	readonly hoverSource: Pick<HoverSource, 'getHovered'>
	readonly hostRef: { readonly current: HTMLElement | null }
	readonly sweep: Omit<ProgressLayerOptions, 'arc' | 'rows'>
}

const buildRingDefinition = (
	options: Readonly<BuildRingDefinitionOptions>,
): DomChartDefinition<RingArcRow, number, number> => {
	const { rows, fit, size, hoverSource, hostRef, sweep } = options
	const generator = ringArcGenerator(fit)
	const progressLayer = createProgressLayer({
		...sweep,
		arc: (row) => generator()(row),
		rows,
	})
	// One mark per ring layer, tracks first so they share the host's layer: tracks scale in through CSS, progress arcs sweep on their own layer renderer.
	const arcs = [
		...rows.filter((row) => row.kind === 'track'),
		...rows.filter((row) => row.kind === 'progress'),
	].map((row) =>
		radialArc<RingArcRow>([row], {
			// radialArc `className` (reference/marks/polar.md); hover/entrance CSS keys on it.
			className: `gc-rg-arc gc-rg-${row.ringIndex} gc-rg-${row.kind}`,
			fill: (datum: Readonly<RingArcRow>) => datum.fill,
			generator,
			id: `ring:${row.key}`,
			key: (datum) => `ring:${datum.key}`,
			// No native mark motion: the progress layer redraws the arc path itself (ring/progress-layer.ts), so the leading cap stays rounded.
			motion: false,
			renderer: row.kind === 'progress' ? progressLayer : undefined,
		}),
	)
	// bklit hit-tests the painted ring paths exactly (scan: hits end at the painted outer radius), so the targets are the static annuli.
	const targets = rows.flatMap((row): AnnulusTarget[] =>
		row.kind === 'track'
			? [
					{
						endAngle: row.endAngle,
						index: row.ringIndex,
						innerRadius: row.innerRadius * fit - HIT_SLACK_PX,
						outerRadius: row.outerRadius * fit + HIT_SLACK_PX,
						startAngle: row.startAngle,
					},
				]
			: [],
	)
	return defineChart({
		focus: createAnnularFocus<RingArcRow>({
			center: size / 2,
			focusable: (point) => point.markId.startsWith('ring:ring-'),
			hovered: hoverSource.getHovered,
			indexOf: ringIndexOf,
			navigable: (point) => point.markId.endsWith('-track'),
			// bklit hit-tests its live motion-scaled paths, so the hit annulus follows the painted spring value, not the target.
			// Accepted divergence: the test runs on pointer moves only. bklit's browser re-dispatches mouse boundary events while a ring scales, so a pointer
			// still within ~4 px of a ring's inner edge flickers between hovered and unhovered (the 1.03 pop moves the edge past it); ours holds the hover.
			scaleOf: (index, hovered) =>
				liveRingScale(hostRef.current, index, hovered),
			targets,
		}),
		focusRing: false,
		guides: false,
		marks: [
			polar({
				id: 'ring',
				inset: RING_INSET_PX,
				marks: arcs,
				radiusRatio: 1,
				scales: { angle: null, radius: null },
			}),
		],
		scales: { x: null, y: null },
		theme: { palette: CHART_PALETTE },
		tooltip: false,
	})
}

/** Reactive chart state passed to `RingShell`'s `overlay` render function. */
export interface RingChartState {
	/** The ring data passed to the chart. */
	readonly data: () => readonly RingData[]
	/** Chart diameter in px. */
	readonly size: () => number
	/** Chart center coordinate in px (half of `size`). */
	readonly center: () => number
	/** Thickness of each ring in px after fit scaling. */
	readonly strokeWidth: () => number
	/** Gap between rings in px after fit scaling. */
	readonly ringGap: () => number
	/** Inner radius of the innermost ring in px after fit scaling. */
	readonly baseInnerRadius: () => number
	/** Sum of all ring values. */
	readonly totalValue: () => number
	/** Index of the hovered/focused ring, or `null`. */
	readonly hoveredIndex: () => number | null
	/** Hovered/focused ring datum, or `undefined`. */
	readonly hoveredRing: () => RingData | undefined
	/** Sets the hovered ring index (`null` clears). */
	readonly setHoveredIndex: (index: number | null) => void
	/** Returns the resolved color of ring `index`. */
	readonly getColor: (index: number) => string
	/** Returns the scaled `{ innerRadius, outerRadius }` in px of ring `index`. */
	readonly getRingRadii: (index: number) => {
		readonly innerRadius: number
		readonly outerRadius: number
	}
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface RingShellProps extends RingChartProps {
	/** Role -> props in paint order (ring/ring-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the chart host with live accessors for geometry and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: RingChartState) => JSX.Element
}

/**
 * Concentric progress rings, one per data item, each filled to `value / maxValue` on a track. `rings` configures single rings and `center` shows the total.
 * Hovering or keyboard-focusing a ring emphasises it, dims the others and shows its label and value in the centre instead of a tooltip.
 * The rings are drawn on the client after mount; on the server the chart renders an empty, correctly sized shell. If the rings do not fit in `size`, they scale down to fit.
 */
export function RingShell(props: RingShellProps) {
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	// The commit that mounts the entrance: stamped by `alignEntrance` when the chart is created, read by the progress layer as its creation clock.
	const renderStart: RenderStart = { current: null }
	const isClient = useIsClient()
	const idPrefix = `r${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const fixedSize = () => props.size
	const fixed = () => props.size !== undefined && props.size !== 0
	const strokeWidth = () => props.strokeWidth ?? 12
	const ringGap = () => props.ringGap ?? 6
	const baseInnerRadius = () => props.baseInnerRadius ?? 60
	const startAngle = () => props.startAngle ?? -Math.PI / 2
	const endAngle = () => props.endAngle ?? (3 * Math.PI) / 2
	const enterStaggerScale = () => props.enterStaggerScale ?? 1
	const geometryScrubbing = () => props.geometryScrubbing ?? false
	const data = () => props.data

	// Fluid mode: <Chart> mounts at the width ParentSize's chain delivers (observer, then one frame; bklit ring-chart.tsx:465), then the host's own observer follows (size/use-fluid-width.ts).
	// The definition's annular hit targets, centre and radii are pixel geometry, so TanStack's host cannot size this chart (TanStack-native host sizing only brings a first-layout paint).
	const { ready: hostReady, width: measuredWidth } = useFluidWidth(() => host, {
		enabled: () => !fixed(),
		epsilon: 0.5,
		initialWidth: INITIAL_WIDTH_PX,
	})
	const size = () => (fixed() ? (fixedSize() ?? 0) : measuredWidth())
	const interactionRef: { current: AnyInteraction | null } = { current: null }
	useTapFocus(hostRef, () => interactionRef.current, { mode: 'tap' })
	const handleRender = (context: { readonly interaction: unknown }): void => {
		interactionRef.current = erase(context.interaction)
	}

	const hover = usePolarHover<RingArcRow>({
		hoveredIndex: () => props.hoveredIndex,
		indexOf: ringIndexOf,
		onHoverChange: () => props.onHoverChange,
	})
	const holdFocus = useKeyboardFocusHold(hostRef, () => interactionRef.current)
	const handleFocusChange = (
		point: ChartPoint<RingArcRow, number, number> | null,
	): void => {
		holdFocus(erase(point))
		hover.handleFocusChange(point)
	}

	const designOuter = () =>
		baseInnerRadius() +
		data().length * strokeWidth() +
		Math.max(0, data().length - 1) * ringGap()
	const availableRadius = () => size() / 2 - RING_INSET_PX
	const fit = () =>
		designOuter() > 0 ? Math.min(1, availableRadius() / designOuter()) : 1

	const totalValue = createMemo(() =>
		data().reduce((sum, ring: Readonly<RingData>) => sum + ring.value, 0),
	)
	const getColor = (index: number): string => {
		const custom = data()[index]?.color
		return custom !== undefined && custom !== ''
			? custom
			: defaultRingColors[index % defaultRingColors.length]!
	}

	const configByIndex = createMemo(
		() =>
			new Map(
				geometryScrubbing()
					? []
					: propsFor<RingProps>(props.table, 'ring').map(
							(config): readonly [number, RingChildConfig] => [
								config.index,
								{
									animate: config.animate !== false,
									color: config.color,
									index: config.index,
									lineCap: config.lineCap ?? 'round',
								},
							],
						),
			),
	)

	const rows = createMemo((): readonly RingArcRow[] => {
		const start = startAngle()
		const end = endAngle()
		const sweep = end - start
		return data().flatMap(
			(ring: Readonly<RingData>, index: number): RingArcRow[] => {
				const config = configByIndex().get(index)
				const innerRadius =
					baseInnerRadius() + index * (strokeWidth() + ringGap())
				const cornerRadius = config?.lineCap === 'butt' ? 0 : strokeWidth() / 2
				const animate = config?.animate ?? true
				const ratio = ring.value / ring.maxValue
				const progress = Number.isFinite(ratio)
					? Math.min(1, Math.max(0, ratio))
					: 0
				const color =
					config?.color !== undefined && config.color !== ''
						? config.color
						: getColor(index)
				const common = {
					animate,
					cornerRadius,
					innerRadius,
					outerRadius: innerRadius + strokeWidth(),
					ringIndex: index,
					startAngle: start,
				}
				const track: RingArcRow = {
					...common,
					endAngle: end,
					fill: RING_BACKGROUND,
					key: `ring-${index}-track`,
					kind: 'track',
				}
				if (progress <= MIN_PROGRESS) {
					return [track]
				}
				return [
					track,
					{
						...common,
						endAngle: start + sweep * progress,
						fill: color,
						key: `ring-${index}-progress`,
						kind: 'progress',
					},
				]
			},
		)
	})

	const ringSprings = createMemo(() => springRings(data().length))
	useHostHoverAttr(
		hover.source,
		() => host,
		() => !geometryScrubbing(),
		MAX_INDEX,
		ringSprings,
	)
	// The first definition's progress layer owns the entrance sweep; a rebuilt definition (resize, data) snaps.
	const sweepClaim: { current: object | null } = { current: null }
	const definition = createMemo(() =>
		buildRingDefinition({
			fit: fit(),
			hostRef,
			hoverSource: hover.source,
			rows: rows(),
			size: size(),
			sweep: {
				claim: sweepClaim,
				enterStaggerScale: enterStaggerScale(),
				enterTransition: props.enterTransition,
				renderStart,
			},
		}),
	)

	const entranceVars = createMemo(() =>
		ringEntranceVars({
			animate: Array.from(
				{ length: data().length },
				(_unused, index) => configByIndex().get(index)?.animate ?? true,
			),
			enterStaggerScale: enterStaggerScale(),
			enterTransition: props.enterTransition,
		}),
	)
	// bklit's `showGlow` (ring.tsx:174) is a drop-shadow in a motion.g style framer-motion never writes to the DOM, so no glow shows (the hovered ring's `g` has computed filter none in bklit's DOM): the prop is not ported.
	const collapsed = () => size() < MIN_RING_SIZE_PX
	const boxStyle = createMemo(() => ({
		...entranceVars(),
		...(fixed()
			? cssOf({ height: fixedSize(), width: fixedSize() })
			: cssOf({ aspectRatio: '1 / 1', width: '100%' })),
		...cssOf(props.style),
	}))
	const hostStyle = createMemo(() =>
		collapsed()
			? boxStyle()
			: {
					...cssOf({
						alignItems: 'center',
						display: 'flex',
						justifyContent: 'center',
						position: 'relative',
					}),
					...boxStyle(),
				},
	)

	const center = () => propsFor<RingCenterProps>(props.table, 'ringCenter')[0]
	const hoveredIndex = useHoverIndex(hover.source)
	const hoveredData = () => {
		const index = hoveredIndex()
		return index === null ? undefined : data()[index]
	}
	const look = chartLook()
	const createChartState = (): RingChartState => ({
		data,
		size,
		center: () => size() / 2,
		strokeWidth: () => strokeWidth() * fit(),
		ringGap: () => ringGap() * fit(),
		baseInnerRadius: () => baseInnerRadius() * fit(),
		totalValue,
		hoveredIndex,
		hoveredRing: hoveredData,
		setHoveredIndex: (index) => {
			if (props.hoveredIndex === undefined) {
				hover.source.setHovered(index)
			}
			props.onHoverChange?.(index)
		},
		getColor,
		getRingRadii: (index) => {
			const scale = fit()
			const inner =
				(baseInnerRadius() + index * (strokeWidth() + ringGap())) * scale
			return {
				innerRadius: inner,
				outerRadius: inner + strokeWidth() * scale,
			}
		},
		host: () => host,
	})

	return (
		<div
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-chart="ring"
			data-slot="chart"
			ref={(el) => {
				host = el
			}}
			style={hostStyle()}
		>
			<Show when={!collapsed()}>
				<Show when={isClient() && hostReady()}>
					{(() => {
						// The entrance clock is taken when the chart is created, before the renderer builds its DOM.
						alignEntrance(() => host, RING_ENTRANCE_ORIGINS, renderStart)
						return (
							<Chart
								ariaDescription={props.ariaDescription}
								ariaLabel={props.ariaLabel ?? 'Ring chart'}
								definition={erase(definition())}
								height={size()}
								idPrefix={idPrefix}
								initialWidth={fixed() ? fixedSize() : size()}
								measureText={measureNoText}
								onFocusChange={erase(handleFocusChange)}
								onRender={erase(handleRender)}
								width={size()}
							/>
						)
					})()}
				</Show>
				<Show when={center()}>
					{(centerProps) => (
						<div style={CENTER_OVERLAY_STYLE}>
							<PolarCenter<RingData>
								class={centerProps().class}
								defaultLabel={centerProps().defaultLabel}
								formatOptions={centerProps().formatOptions}
								hoveredData={hoveredData()}
								innerRadius={baseInnerRadius() * fit()}
								labelClass={centerProps().labelClass}
								prefix={centerProps().prefix}
								render={centerProps().render}
								suffix={centerProps().suffix}
								totalValue={totalValue()}
								valueClass={centerProps().valueClass}
							/>
						</div>
					)}
				</Show>
				<Show when={props.overlay} keyed>
					{(renderOverlay) => renderOverlay(createChartState())}
				</Show>
			</Show>
		</div>
	)
}
