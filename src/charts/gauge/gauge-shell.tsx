// Ported from bklit-tanstack-charts (MIT) migrated/charts/gauge.tsx at 9bdabac.
// Native TanStack Charts gauge (notch marks in gauge/definition.ts); value changes morph natively. Only the centre/label
// stat reuses the bklit number-flow helpers (TanStack has no number-tween text mark).
// A gauge has no config-carrier children, so the shell reads its props directly. The component body runs once: what React recomputed per render is a memo here.
import type { JSX } from '@solidjs/web'

import { isServer } from '@solidjs/web'
import {
	createMemo,
	createSignal,
	createUniqueId,
	isHydrating,
	onSettled,
	Show,
} from 'solid-js'

import type { GaugeChartProps, GaugeOrientation } from './gauge-props'
import type { NotchEnter } from './transition'

import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { prefersReducedMotion } from '../loading/reduced-motion'
import { ResourceHost } from '../resource-host'
import { cssOf } from '../style'
import { joinClasses } from '../table'
import { ARC_ASPECT, buildGaugeDefinition, gaugeMotion } from './definition'
import { buildEnterCss } from './enter-css'
import { alignEntranceLag } from './entrance-lag'
import { defaultGaugeStatFormat, GaugeCenter, GaugeLabelLayout } from './label'
import {
	clampStagger,
	DEFAULT_ACTIVE_FILL_OPACITY,
	DEFAULT_INACTIVE_FILL_OPACITY,
	DEFAULT_LINEAR_HEIGHT,
} from './notches'
import { toNotchEnter } from './transition'

const ARC_MAX_WIDTH = 560

// A gauge has no focusable data: `keyboard: false` makes the native host tabIndex -1 (no tab stop) while the svg stays one
// role="img" whose label carries the reading.
const gaugeAriaLabel = (value: number): string => `Gauge: ${Math.round(value)}%`

type GradientPair = readonly [string, string]

/** Callers pass fresh gradient tuples each render; keep one identity per colour pair so the definition only rebuilds on a real change. */
const gradientPair = (
	gradient: () => GradientPair | undefined,
): (() => GradientPair | undefined) => {
	const memo = createMemo<GradientPair | undefined>(
		() => {
			const first = gradient()?.[0]
			const second = gradient()?.[1]
			return first === undefined || second === undefined
				? undefined
				: ([first, second] as const)
		},
		{ equals: (a, b) => a?.[0] === b?.[0] && a?.[1] === b?.[1] },
	)
	return memo
}

// bklit paints each active notch with one `url(#gauge-theme-active)` gradient (objectBoundingBox, chart-1 -> chart-5) when `useGradient` has no `activeGradient`.
function ThemeGradient(props: { readonly id: string }) {
	return (
		<linearGradient id={props.id} x1="0%" x2="100%" y1="0%" y2="0%">
			<stop offset="0%" stop-color="var(--chart-1)" />
			<stop offset="100%" stop-color="var(--chart-5)" />
		</linearGradient>
	)
}

/** Reactive chart state passed to `GaugeShell`'s `overlay` render function. */
export interface GaugeChartState {
	/** Current gauge value (0 to 100). */
	readonly value: () => number
	/** Gauge orientation (`"arc"` or `"linear"`). */
	readonly orientation: () => GaugeOrientation
	/** Total number of notches along the gauge track. */
	readonly totalNotches: () => number
	/** Number of currently active (lit) notches. */
	readonly activeNotches: () => number
	/** Optional numeric center/label value when provided. */
	readonly centerValue: () => number | undefined
	/** The gauge's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

/** Props of the `GaugeShell` kit shell (adds `overlay`). */
export interface GaugeShellProps extends GaugeChartProps {
	/** Custom overlay rendered inside the gauge host with live accessors for value and notch counts.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: GaugeChartState) => JSX.Element
}

/** Notch gauge shell that shows a 0 to 100 `value`, as an arc (default) or a horizontal track (`orientation="linear"`). */
export function GaugeShell(props: GaugeShellProps) {
	let host: HTMLDivElement | undefined
	// Motion's creation clock: the start of the work that mounts the chart.
	const renderStart = performance.now()
	const orientation = () => props.orientation ?? 'arc'
	const linear = () => orientation() === 'linear'
	const width = () => props.width
	const height = () => props.height
	const totalNotches = () => props.totalNotches ?? 40
	const notchCornerRadius = () => props.notchCornerRadius ?? 0
	const linearHeight = () => props.linearHeight ?? DEFAULT_LINEAR_HEIGHT
	const formatOptions = () => props.formatOptions ?? defaultGaugeStatFormat
	const defaultLabel = () => props.defaultLabel ?? 'Total'
	const labelPlacement = () => props.labelPlacement ?? 'top'
	const labelAlign = () => props.labelAlign ?? 'start'
	// Fluid linear gauges ignore `height` and use `linearHeight` (gauge.tsx:683-705); only a fixed `width` honours `height` (gauge.tsx:669-679).
	const trackHeight = () =>
		linear() && width() === undefined
			? linearHeight()
			: (height() ?? linearHeight())

	const animate = !prefersReducedMotion()
	const enter = createMemo((): NotchEnter =>
		toNotchEnter(props.enterTransition),
	)
	const stagger = () => clampStagger(props.enterStaggerScale ?? 1)
	const enterVars = createMemo(() =>
		animate
			? Object.fromEntries<string>([
					['--gc-gn-dur', `${enter().durationMs}ms`],
					['--gc-gn-s', String(stagger())],
				])
			: undefined,
	)
	const activePair = gradientPair(() => props.activeGradient)
	const inactivePair = gradientPair(() => props.inactiveGradient)
	const idPrefix = `g${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const [hydrating, setHydrating] = createSignal(isServer || isHydrating())
	onSettled(() => {
		setHydrating(false)
	})
	const themeGradientId = `${idPrefix}-gauge-theme-active`
	const needsThemeGradient = () =>
		(props.useGradient ?? false) &&
		props.activeGradient === undefined &&
		(props.activeFill ?? '') === ''

	// Linear notches are rects unless tapered (`uniformWidth` false); arc notches are always straight-sided polygons, as in bklit
	// (chord inner edge by default, parallel sides when `uniformWidth`).
	const polygon = () =>
		!linear() || props.uniformWidth === false || notchCornerRadius() > 0
	const fixed = () => width() !== undefined && height() !== undefined

	const definition = createMemo(() =>
		buildGaugeDefinition({
			activeFillOpacity: props.activeFillOpacity ?? DEFAULT_ACTIVE_FILL_OPACITY,
			animate,
			endAngle: props.endAngle ?? 405,
			fill: {
				activeFill: props.activeFill,
				activeGradient: activePair(),
				inactiveFill: props.inactiveFill,
				inactiveGradient: inactivePair(),
				themeGradientPaint: `url(#${themeGradientId})`,
				total: totalNotches(),
				useGradient: props.useGradient ?? false,
			},
			fixedArc: fixed()
				? { height: height() ?? 0, width: width() ?? 0 }
				: undefined,
			inactiveFillOpacity:
				props.inactiveFillOpacity ?? DEFAULT_INACTIVE_FILL_OPACITY,
			linear: linear(),
			notchCornerRadius: notchCornerRadius(),
			notchLengthPercent: props.notchLengthPercent ?? 100,
			notchWidthPercent: props.notchWidthPercent ?? 80,
			polygon: polygon(),
			spacing: props.spacing ?? 25,
			startAngle: props.startAngle ?? 135,
			trackHeight: trackHeight(),
			uniformWidth: props.uniformWidth,
			value: props.value,
		}),
	)

	// bklit's fixed-width linear gauge has no min-width (the minimum belongs to the fluid wrapper, `linearClip`).
	const trackStyle = () =>
		cssOf({ height: trackHeight(), width: width() ?? '100%' })
	const linearClipStyle = () =>
		cssOf({ height: trackHeight(), minWidth: props.minWidth ?? 200 })
	const arcRootStyle = () => ({
		...enterVars(),
		...cssOf({ minWidth: fixed() ? undefined : (props.minWidth ?? 300) }),
	})
	const arcHostStyle = () =>
		cssOf({
			containerType: 'size',
			...(fixed()
				? { height: height(), width: width() }
				: { maxWidth: ARC_MAX_WIDTH }),
		})

	const enterAttr = animate ? '' : undefined
	const look = chartLook()
	const rootClass = (...parts: (string | undefined)[]) =>
		joinClasses(look.class, ...parts)
	const hydratingAttr = () => (hydrating() ? '' : undefined)
	// Entrance starts on the first draw, without bklit's ParentSize frames (gauge.tsx:685), at the user's direction (no frame waits); the curve is unchanged.
	if (animate) alignEntranceLag(() => host, renderStart)

	const ariaLabel = () => gaugeAriaLabel(props.value)
	const enterCss = () =>
		animate ? <style>{buildEnterCss(enter())}</style> : undefined
	const defs = () => (
		<ResourceHost
			idPrefix={idPrefix}
			resources={
				needsThemeGradient() ? (
					<ThemeGradient id={themeGradientId} />
				) : undefined
			}
		/>
	)

	const createChartState = (): GaugeChartState => ({
		value: () => props.value,
		orientation,
		totalNotches,
		activeNotches: () =>
			Math.round(
				(Math.min(100, Math.max(0, props.value)) / 100) * totalNotches(),
			),
		centerValue: () => props.centerValue,
		host: () => host,
	})

	return (
		<Show
			when={linear()}
			fallback={
				<div
					class={rootClass(
						'bk-gauge',
						fixed() ? 'bk-gauge-fixed' : undefined,
						props.class,
					)}
					data-gc-chart=""
					data-gc-gn={enterAttr}
					data-gc-hydrating={hydratingAttr()}
					style={arcRootStyle()}
				>
					{enterCss()}
					<div
						class={
							fixed() ? 'bk-gauge-host' : 'bk-gauge-host bk-gauge-host-fluid'
						}
						ref={(el) => {
							host = el
						}}
						style={arcHostStyle()}
					>
						<Chart
							ariaLabel={ariaLabel()}
							aspectRatio={fixed() ? undefined : ARC_ASPECT}
							definition={definition()}
							height={fixed() ? height() : undefined}
							renderer={gaugeMotion}
							width={fixed() ? width() : undefined}
						/>
						{defs()}
						<Show when={props.centerValue !== undefined}>
							<GaugeCenter
								format={formatOptions()}
								label={defaultLabel()}
								prefix={props.prefix}
								suffix={props.suffix}
								value={props.centerValue ?? 0}
							/>
						</Show>
						<Show when={props.overlay} keyed>
							{(renderOverlay) => renderOverlay(createChartState())}
						</Show>
					</div>
				</div>
			}
		>
			{/* bklit's fluid linear gauge renders track and label inside a `linearHeight`-tall box through visx ParentSize, whose measurement
          div is absolute with overflow hidden (gauge.tsx:683-705): the label is clipped to the track height, so a bottom label is not visible. A fixed `width` skips that box. */}
			<div
				class={rootClass('bk-gauge-flow', props.class)}
				data-gc-chart=""
				data-gc-gn={enterAttr}
				data-gc-hydrating={hydratingAttr()}
				style={enterVars()}
			>
				{enterCss()}
				<Show when={width() === undefined} fallback={<Labelled />}>
					<div class="bk-gauge-clip" style={linearClipStyle()}>
						<div class="bk-gauge-clip-box">
							<div class="bk-gauge-clip-inner">
								<Labelled />
							</div>
						</div>
					</div>
				</Show>
				<Show when={props.overlay} keyed>
					{(renderOverlay) => renderOverlay(createChartState())}
				</Show>
			</div>
		</Show>
	)

	function Labelled() {
		return (
			<GaugeLabelLayout
				align={labelAlign()}
				format={formatOptions()}
				label={defaultLabel()}
				placement={labelPlacement()}
				prefix={props.prefix}
				suffix={props.suffix}
				value={props.centerValue}
			>
				<div
					ref={(el) => {
						host = el
					}}
					style={trackStyle()}
				>
					<Chart
						ariaLabel={ariaLabel()}
						definition={definition()}
						height={trackHeight()}
						renderer={gaugeMotion}
						width={width()}
					/>
					{defs()}
				</div>
			</GaugeLabelLayout>
		)
	}
}
