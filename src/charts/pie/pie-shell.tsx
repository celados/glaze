// Ported from bklit-tanstack-charts (MIT) migrated/charts/pie-chart.tsx at 9bdabac.
// Bklit PieChart on native radialArc slices inside polar(): motion() staggered entrance, native focus via onFocusChange.
// Custom: a painted-geometry arc generator (pie/arc.ts; states cannot move or scale an arc) and the NumberFlow center overlay.
// The migration read its slice and center options from `PieSlice` / `PieCenter` children; a Glaze chart builds the table from data props (pie/pie-table.ts).
// The component body runs once: what React recomputed per render is a memo here, and hover never rebuilds the definition (it is a host attribute and fixed CSS).
import type { JSX } from '@solidjs/web'
import type {
	ChartMotionTransition,
	DomChartDefinition,
} from '@tanstack/charts'

import { defineChart } from '@tanstack/charts/scene'
import { pie as d3Pie } from 'd3-shape'
import { createMemo, createUniqueId, Show } from 'solid-js'

import type { ChartPoint } from '../../primitives/chart'
import type { AnyInteraction } from '../erased-types'
import type { AnnulusTarget } from '../polar/polar-hover'
import type { ChildTable } from '../table'
import type { PieArcRow } from './arc'
import type {
	PieArcData,
	PieCenterProps,
	PieData,
	PieEnterTransition,
	PieSliceProps,
} from './model'
import type { PieChartProps } from './pie-props'

import {
	toEaseFn,
	toMotionTransition,
} from '../../motion/chart/enter-transition'
import {
	Chart,
	chartMotionRenderer,
	polar,
	radialArc,
} from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { FADE_OPACITY } from '../design-tokens'
import { erase } from '../erased-types'
import { userGradients } from '../gradients'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { CHART_PALETTE } from '../palette'
import { PolarCenter } from '../polar/center-shell'
import { measureNoText } from '../polar/measure-no-text'
import {
	buildPieCss,
	createPieHoverSprings,
	MAX_INDEX,
	pieHoverVars,
} from '../polar/polar-dim'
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
import { pieArcGenerator, pieArcPath } from './arc'
import { defaultPieColors } from './model'

/** Default distance in pixels a hovered slice moves out, used when `hoverOffset` is not set. */
export const DEFAULT_HOVER_OFFSET = 10
const FULL_SWEEP_END_ANGLE = (3 * Math.PI) / 2
const STAGGER_EACH_MS = 80
const STAGGER_OFFSET_MS = 100
const pieIndexOf = (datum: Readonly<PieArcRow>): number => datum.sliceIndex
const MIN_PIE_SIZE_PX = 10
// bklit draws no path until the swept angle exceeds 0.01 rad; a clip wedge thinner than that anti-aliases into a visible hairline.
const MIN_SWEEP_RAD = 0.01

// One module-level renderer: the entrance replays on mount, reduced motion is honoured.
const pieRenderer = chartMotionRenderer({
	initial: 'always',
	respectReducedMotion: true,
})

// Mark-level `motion` (staggered entrance) is only consulted on a client mount; an SSR-adopted
// chart replays with the renderer default. Mount the chart after hydration so the stagger applies.

const CENTER_OVERLAY_STYLE = cssOf({
	alignItems: 'center',
	display: 'flex',
	inset: 0,
	justifyContent: 'center',
	pointerEvents: 'none',
	position: 'absolute',
})

interface BuildDefinitionOptions {
	readonly rows: readonly PieArcRow[]
	readonly innerRadius: number
	readonly cornerRadius: number
	readonly hoverOffset: number
	readonly enterTransition: PieEnterTransition | undefined
	readonly enterStaggerScale: number
	readonly size: number
	readonly gradients: ReturnType<typeof userGradients>
}

/** Entrance tween whose first sliver (under bklit's 0.01 rad threshold) stays invisible. */
const sliceEnterMotion = (
	row: Readonly<PieArcRow>,
	enterTransition: PieEnterTransition | undefined,
): ChartMotionTransition => {
	const base = toMotionTransition(enterTransition)
	const sweep = row.endAngle - row.startAngle
	if (base.type !== 'tween' || sweep <= 0) {
		return base
	}
	const ease = toEaseFn(enterTransition?.ease)
	return {
		...base,
		easing: (progress: number): number => {
			const eased = ease(progress)
			return eased * sweep <= MIN_SWEEP_RAD ? 0 : eased
		},
	}
}

const buildPieDefinition = (
	options: Readonly<BuildDefinitionOptions>,
): DomChartDefinition<PieArcRow, number, number> => {
	const {
		rows,
		innerRadius,
		cornerRadius,
		hoverOffset,
		enterTransition,
		enterStaggerScale,
		size,
		gradients,
	} = options
	const generator = pieArcGenerator({ cornerRadius, innerRadius })
	// One mark per slice: the native entrance sweeps a whole mark through its own angle, so
	// per-slice marks give each slice bklit's own staggered sweep (a single mark sweeps as one).
	const slices = rows.map((row) =>
		radialArc<PieArcRow>([row], {
			// radialArc `className` (reference/marks/polar.md); the hover CSS selects `gc-pie-arc`.
			className: `gc-pie-arc gc-pie-s${row.sliceIndex}`,
			fill: (datum: Readonly<PieArcRow>) => datum.fill,
			generator,
			id: `pie:slice-${row.sliceIndex}`,
			key: (datum) => `pie:slice-${datum.sliceIndex}`,
			motion: (ctx) => {
				// bklit snaps the slices on a data change; hover pop-out is host-attribute CSS and never reaches the definition.
				if (ctx.phase !== 'enter') {
					return false
				}
				if (!row.animate) {
					return false
				}
				return {
					delay:
						(STAGGER_OFFSET_MS + row.sliceIndex * STAGGER_EACH_MS) *
						enterStaggerScale,
					transition: sliceEnterMotion(row, enterTransition),
				}
			},
		}),
	)
	// Hit-test the static painted sectors (bklit's invisible hitbox is the base path, outer radius size/2 - hoverOffset), so pointer
	// focus never depends on the animated geometry.
	const targets: AnnulusTarget[] = rows.map((row) => ({
		endAngle: row.endAngle,
		index: row.sliceIndex,
		innerRadius,
		outerRadius: size / 2 - hoverOffset,
		startAngle: row.startAngle,
	}))
	return defineChart({
		focus: createAnnularFocus<PieArcRow>({
			center: size / 2,
			focusable: (point) => point.markId.startsWith('pie:slice-'),
			indexOf: pieIndexOf,
			navigable: (point) => point.markId.startsWith('pie:slice-'),
			targets,
		}),
		focusRing: false,
		gradients,
		guides: false,
		marks: [
			polar({
				id: 'pie',
				inset: hoverOffset,
				marks: slices,
				radiusRatio: 1,
				scales: { angle: null, radius: null },
			}),
		],
		scales: { x: null, y: null },
		theme: { palette: CHART_PALETTE },
		tooltip: false,
	})
}

/** Reactive chart state passed to `PieShell`'s `overlay` render function. */
export interface PieChartState {
	/** The slice data passed to the chart. */
	readonly data: () => readonly PieData[]
	/** Computed arc geometry for each slice, in data order. */
	readonly arcs: () => readonly PieArcData[]
	/** Chart diameter in px. */
	readonly size: () => number
	/** Chart center coordinate in px (half of `size`). */
	readonly center: () => number
	/** Outer radius in px after reserving `hoverOffset`. */
	readonly outerRadius: () => number
	/** Inner radius in px (`0` for a solid pie). */
	readonly innerRadius: () => number
	/** Sum of all slice values. */
	readonly totalValue: () => number
	/** Index of the hovered/focused slice, or `null`. */
	readonly hoveredIndex: () => number | null
	/** Hovered/focused slice datum, or `undefined`. */
	readonly hoveredSlice: () => PieData | undefined
	/** Sets the hovered slice index (`null` clears). */
	readonly setHoveredIndex: (index: number | null) => void
	/** Returns the resolved color of slice `index`. */
	readonly getColor: (index: number) => string
	/** Returns the resolved fill paint of slice `index`. */
	readonly getFill: (index: number) => string
	/** `true` once the chart is mounted and measured on the client. */
	readonly isLoaded: () => boolean
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface PieShellProps extends PieChartProps {
	/** Role -> props in paint order (pie/pie-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the chart host with live accessors for geometry and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: PieChartState) => JSX.Element
}

/**
 * Pie or donut chart shell: slices drawn on the client after mount (on the server it renders an empty, correctly sized shell),
 * hovering or keyboard-focusing a slice pops it out, dims the others and shows that slice's label and value in the centre instead of a tooltip.
 */
export function PieShell(props: PieShellProps) {
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	const isClient = useIsClient()
	const idPrefix = `p${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const fixedSize = () => props.size
	const fixed = () => props.size !== undefined && props.size !== 0
	const innerRadius = () => props.innerRadius ?? 0
	const cornerRadius = () => props.cornerRadius ?? 0
	const hoverOffset = () => props.hoverOffset ?? DEFAULT_HOVER_OFFSET
	const enterStaggerScale = () => props.enterStaggerScale ?? 1
	const geometryScrubbing = () => props.geometryScrubbing ?? false
	const data = () => props.data

	// Fluid mode: <Chart> mounts at the width ParentSize's chain delivers (observer, then one frame; bklit pie-chart.tsx:500), then the host's own observer follows (size/use-fluid-width.ts).
	// The definition's annular hit targets and the grow outlines are pixel geometry, so TanStack's host cannot size this chart (TanStack-native host sizing only brings a first-layout paint).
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

	const { source, handleFocusChange: reportFocus } = usePolarHover<PieArcRow>({
		hoveredIndex: () => props.hoveredIndex,
		indexOf: pieIndexOf,
		onHoverChange: () => props.onHoverChange,
	})
	const holdFocus = useKeyboardFocusHold(hostRef, () => interactionRef.current)
	const handleFocusChange = (
		point: ChartPoint<PieArcRow, number, number> | null,
	): void => {
		holdFocus(erase(point))
		reportFocus(point)
	}

	const totalValue = createMemo(() =>
		data().reduce((sum, datum: Readonly<PieData>) => sum + datum.value, 0),
	)
	const getColor = (index: number): string => {
		const custom = data()[index]?.color
		return custom !== undefined && custom !== ''
			? custom
			: defaultPieColors[index % defaultPieColors.length]!
	}
	const getFill = (index: number): string => {
		const custom = data()[index]?.fill
		return custom !== undefined && custom !== '' ? custom : getColor(index)
	}

	const arcs = createMemo((): PieArcData[] =>
		d3Pie<PieData>()
			.value((datum: Readonly<PieData>) => datum.value)
			.startAngle(props.startAngle ?? -Math.PI / 2)
			.endAngle(props.endAngle ?? FULL_SWEEP_END_ANGLE)
			.padAngle(props.padAngle ?? 0)
			.sort(null)([...data()])
			.map((arc, index) => ({
				data: arc.data,
				endAngle: arc.endAngle,
				index,
				padAngle: arc.padAngle,
				startAngle: arc.startAngle,
				value: arc.value,
			})),
	)

	const configByIndex = createMemo(
		() =>
			new Map(
				geometryScrubbing()
					? []
					: propsFor<PieSliceProps>(props.table, 'pieSlice').map(
							(config) => [config.index, config] as const,
						),
			),
	)

	const rows = createMemo((): readonly PieArcRow[] =>
		arcs().map((arc) => {
			const config = configByIndex().get(arc.index)
			const effect = config?.hoverEffect ?? 'translate'
			return {
				animate: config?.animate !== false,
				effect,
				endAngle: arc.endAngle,
				fill:
					config?.fill !== undefined && config.fill !== ''
						? config.fill
						: getFill(arc.index),
				offset: effect === 'none' ? 0 : (config?.hoverOffset ?? hoverOffset()),
				padAngle: arc.padAngle,
				sliceIndex: arc.index,
				startAngle: arc.startAngle,
			}
		}),
	)

	// Hover is host attribute + fixed CSS for every effect, so no hover state reaches the definition. Grow is a uniform scale on a pie and a
	// precomputed grown outline on a donut (geometry vars set once on the host).
	const growGeometry = createMemo(() => ({
		isDonut: innerRadius() >= 1,
		outerRadius: size() / 2 - hoverOffset(),
		pathAt: (row: Readonly<PieArcRow>, radius: number): string =>
			pieArcPath(
				{ cornerRadius: cornerRadius(), innerRadius: innerRadius() },
				radius,
				row,
			),
	}))
	// bklit's `showGlow` (pie-slice.tsx:183) is a drop-shadow in a motion.path style framer-motion never writes to the DOM, so no glow shows: the prop is not ported.
	const dimCss = createMemo(() => buildPieCss(FADE_OPACITY, arcs().length))
	const hoverGeometry = createMemo(() => pieHoverVars(rows(), growGeometry()))
	const hoverSprings = createMemo(() =>
		createPieHoverSprings(rows(), growGeometry()),
	)
	useHostHoverAttr(
		source,
		() => host,
		() => !geometryScrubbing(),
		MAX_INDEX,
		hoverSprings,
	)
	const collapsed = () => size() < MIN_PIE_SIZE_PX
	const definition = createMemo(() =>
		buildPieDefinition({
			cornerRadius: cornerRadius(),
			enterStaggerScale: enterStaggerScale(),
			enterTransition: props.enterTransition,
			gradients: userGradients(props.table),
			hoverOffset: hoverOffset(),
			innerRadius: innerRadius(),
			rows: rows(),
			size: size(),
		}),
	)

	const boxStyle = createMemo(() => ({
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
					...hoverGeometry().vars,
					...boxStyle(),
				},
	)

	const center = () => propsFor<PieCenterProps>(props.table, 'pieCenter')[0]
	const hoveredIndex = useHoverIndex(source)
	// Scrub mode never shows hover state in the center.
	const hoveredData = () => {
		const index = hoveredIndex()
		return geometryScrubbing() || index === null ? undefined : data()[index]
	}
	const look = chartLook()
	const createChartState = (): PieChartState => ({
		data,
		arcs,
		size,
		center: () => size() / 2,
		outerRadius: () => Math.max(0, size() / 2 - hoverOffset()),
		innerRadius,
		totalValue,
		hoveredIndex,
		hoveredSlice: hoveredData,
		setHoveredIndex: (index) => {
			if (props.hoveredIndex === undefined) {
				source.setHovered(index)
			}
			props.onHoverChange?.(index)
		},
		getColor,
		getFill,
		isLoaded: () => isClient() && hostReady(),
		host: () => host,
	})

	return (
		<div
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-chart="pie"
			data-gc-grow={
				collapsed() || hoverGeometry().grow === ''
					? undefined
					: hoverGeometry().grow
			}
			data-slot="chart"
			ref={(el) => {
				host = el
			}}
			style={hostStyle()}
		>
			<Show when={!collapsed()}>
				<style>{dimCss()}</style>
				<Show when={isClient() && hostReady()}>
					<Chart
						ariaDescription={props.ariaDescription}
						ariaLabel={props.ariaLabel ?? 'Pie chart'}
						definition={erase(definition())}
						height={size()}
						idPrefix={idPrefix}
						initialWidth={fixed() ? fixedSize() : size()}
						measureText={measureNoText}
						onFocusChange={erase(handleFocusChange)}
						onRender={erase(handleRender)}
						renderer={pieRenderer}
						width={size()}
					/>
				</Show>
				<Show when={center()}>
					{(centerProps) => (
						<div style={CENTER_OVERLAY_STYLE}>
							<Show when={innerRadius() > 0}>
								<PolarCenter<PieData>
									class={centerProps().class}
									defaultLabel={centerProps().defaultLabel}
									formatOptions={centerProps().formatOptions}
									hoveredData={hoveredData()}
									innerRadius={innerRadius()}
									labelClass={centerProps().labelClass}
									prefix={centerProps().prefix}
									render={centerProps().render}
									suffix={centerProps().suffix}
									totalValue={totalValue()}
									valueClass={centerProps().valueClass}
								/>
							</Show>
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
