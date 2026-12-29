/* @license Effect UI sparkline component, MIT (Poggen/fluid-effect-ui at faa9e205). */
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import type {
	SparklineChartState,
	SparklineConfigProps,
	SparklineCrosshair,
	SparklineDatum,
	SparklineKind,
	SparklinePadding,
	SparklineShellProps,
	SparklineSpringConfig,
} from './types'

import {
	mountSparklineHost,
	type SparklineFrame,
	type SparklineHostController,
} from '../../motion/chart/sparkline-host'
import { chart as chartLook } from '../../stylex/chart'
import { cssOf } from '../style'
import { joinClasses } from '../table'
import {
	buildSparklineBarSegment,
	describeSparkline,
	sparklineBarWidth,
} from './geometry'
import {
	sparklineFillPath,
	sparklineHeight,
	sparklineLayout,
	sparklinePadding,
	sparklineStrokePath,
	sparklineValues,
	sparklineWidth,
} from './layout'

const GUIDE_COLOR = 'var(--chart-indicator-color)'

const SPARKLINE_OWN_KEYS = [
	'data',
	'kind',
	'curve',
	'fill',
	'fillOpacity',
	'color',
	'strokeWidth',
	'height',
	'width',
	'padding',
	'yDomain',
	'barGap',
	'barRadius',
	'crosshair',
	'dot',
	'endDot',
	'showHighlight',
	'inactiveOpacity',
	'interactive',
	'hoverIndex',
	'onHoverChange',
	'animate',
	'animationDuration',
	'animationEasing',
	'dataTransitionDuration',
	'hoverTransition',
	'springConfig',
	'ariaLabel',
	'class',
	'style',
	'overlay',
	'ref',
] as const

/**
 * Sparkline composition shell: renders the responsive SVG sparkline (`area`, `line`, or `bar`),
 * attaches the framework-neutral motion/interaction host, and exposes reactive chart state to `overlay`.
 */
export function SparklineShell(props: SparklineShellProps) {
	const rest = omit(props, ...SPARKLINE_OWN_KEYS)
	const look = chartLook()
	const uid = createUniqueId()
	const fillId = `${uid}-fill`
	const guideId = `${uid}-guide`
	const clipId = `${uid}-highlight`

	let host: HTMLDivElement | undefined
	let controller: SparklineHostController | undefined

	const [measuredWidth, setMeasuredWidth] = createSignal(sparklineWidth)
	const [localHover, setLocalHover] = createSignal<number | null>(null)

	const kind = createMemo<SparklineKind>(() => props.kind ?? 'line')
	const hover = createMemo<number | null>(() =>
		props.hoverIndex === undefined ? localHover() : props.hoverIndex,
	)
	const width = createMemo(() => props.width ?? measuredWidth())

	// Immutable snapshots read every nested field so in-place Solid store mutations
	// re-trigger the host effect and preserve true previous values for diffing.
	const dataSnapshot = createMemo<readonly SparklineDatum[]>(() =>
		props.data.map((item) => ({ label: item.label, value: item.value })),
	)
	const paddingSnapshot = createMemo<
		number | Partial<SparklinePadding> | undefined
	>(() => {
		const p = props.padding
		if (p === undefined || typeof p === 'number') return p
		return { top: p.top, right: p.right, bottom: p.bottom, left: p.left }
	})
	const yDomainSnapshot = createMemo<
		readonly [number | null, number | null] | undefined
	>(() => {
		const d = props.yDomain
		return d === undefined ? undefined : ([d[0], d[1]] as const)
	})
	const springConfigSnapshot = createMemo<SparklineSpringConfig | undefined>(
		() => {
			const sc = props.springConfig
			return sc === undefined
				? undefined
				: { stiffness: sc.stiffness, damping: sc.damping }
		},
	)

	const config = createMemo<SparklineConfigProps>(() => ({
		data: dataSnapshot(),
		kind: kind(),
		curve: props.curve,
		fill: props.fill,
		fillOpacity: props.fillOpacity,
		color: props.color,
		strokeWidth: props.strokeWidth,
		height: props.height,
		width: props.width,
		padding: paddingSnapshot(),
		yDomain: yDomainSnapshot(),
		barGap: props.barGap,
		barRadius: props.barRadius,
		crosshair: props.crosshair,
		dot: props.dot,
		endDot: props.endDot,
		showHighlight: props.showHighlight,
		inactiveOpacity: props.inactiveOpacity,
		interactive: props.interactive,
		hoverIndex: props.hoverIndex,
		animate: props.animate,
		animationDuration: props.animationDuration,
		animationEasing: props.animationEasing,
		dataTransitionDuration: props.dataTransitionDuration,
		hoverTransition: props.hoverTransition,
		springConfig: springConfigSnapshot(),
		ariaLabel: props.ariaLabel,
	}))
	const height = createMemo(() => sparklineHeight(config()))
	const padding = createMemo(() => sparklinePadding(config()))
	const values = createMemo(() => sparklineValues(config()))
	const layout = createMemo(() => sparklineLayout(config(), width()))

	const hovered = createMemo(() => {
		const index = hover()
		return index === null ? undefined : layout().points[index]
	})
	const active = createMemo(() => {
		const point = hovered()
		return point !== undefined && Number.isFinite(point.y)
	})
	const end = createMemo(() => {
		const points = layout().points
		for (let i = points.length - 1; i >= 0; i--) {
			if (Number.isFinite(points[i]!.y)) return points[i]
		}
		return undefined
	})
	const color = createMemo(() => props.color ?? 'var(--chart-line-primary)')
	const variant = createMemo<SparklineCrosshair>(
		() => props.crosshair ?? 'dashed',
	)
	const highlight = createMemo(() => active() && props.showHighlight !== false)
	const inactiveOpacity = createMemo(
		() => props.inactiveOpacity ?? (kind() === 'bar' ? 0.4 : 0.5),
	)
	const strokeWidth = createMemo(() => props.strokeWidth ?? 1.5)
	const baseStroke = createMemo(() => sparklineStrokePath(config(), layout()))
	const baseFill = createMemo(() => sparklineFillPath(config(), layout()))
	const slot = createMemo(
		() => layout().band || width() / Math.max(1, layout().points.length - 1),
	)
	const ariaLabel = createMemo(
		() => props.ariaLabel ?? describeSparkline(values()),
	)

	// Static initial coordinates for SSR and first paint; subsequent updates are owned
	// exclusively by `sparkline-host.ts` so reactive renders never clobber springs.
	const initialPoint = untrack(() => {
		const point = hovered()
		return point !== undefined && Number.isFinite(point.y) ? point : undefined
	})
	const initialGuideTransform = `translate(${initialPoint?.x ?? 0} 0)`
	const initialDotCy = String(initialPoint?.y ?? 0)

	const hostFrame = createMemo<SparklineFrame>(() => ({
		configuration: config(),
		width: width(),
		hover: hover(),
	}))

	const notifyHover = (nextIndex: number | null) => {
		setLocalHover(nextIndex)
		props.onHoverChange?.(nextIndex)
	}

	onSettled(() => {
		if (!host) return
		controller = mountSparklineHost(
			host,
			untrack(hostFrame),
			(nextWidth) => setMeasuredWidth(nextWidth),
			notifyHover,
		)
		return () => {
			controller?.destroy()
			controller = undefined
		}
	})

	createEffect(
		() => hostFrame(),
		(frame, prev) => {
			if (prev === undefined) return
			controller?.update(frame)
		},
	)

	const hostStyle = createMemo(() => ({
		...cssOf(props.style),
		height: `${height()}px`,
		...(props.width === undefined ? {} : { width: `${width()}px` }),
	}))

	const chartState: SparklineChartState = {
		data: dataSnapshot,
		kind,
		width,
		height,
		layout,
		hoveredIndex: hover,
		hoveredDatum: () => {
			const index = hover()
			return index === null ? undefined : dataSnapshot()[index]
		},
		hoveredPoint: hovered,
		setHoveredIndex: notifyHover,
	}

	return (
		<div
			{...rest}
			ref={(el) => {
				host = el
				if (typeof props.ref === 'function') props.ref(el)
			}}
			data-gc-sparkline={props.id ?? ''}
			data-sparkline-index={hover() === null ? undefined : String(hover())}
			class={joinClasses(look.class, props.class)}
			style={hostStyle()}
		>
			<svg
				role="img"
				aria-label={ariaLabel()}
				viewBox={`0 0 ${width()} ${height()}`}
				width="100%"
				height={String(height())}
				preserveAspectRatio="none"
				tabindex={props.interactive === false ? undefined : 0}
			>
				<defs>
					<Show when={kind() === 'area' && props.fill !== 'solid'}>
						<linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
							<stop
								offset="0"
								stop-color={color()}
								stop-opacity={String(props.fillOpacity ?? 0.3)}
							/>
							<stop offset="1" stop-color={color()} stop-opacity="0" />
						</linearGradient>
					</Show>
					<Show when={variant() === 'gradient'}>
						<linearGradient id={guideId} x1="0" x2="0" y1="0" y2="1">
							<stop offset="0" stop-color={GUIDE_COLOR} stop-opacity="0" />
							<stop offset="0.5" stop-color={GUIDE_COLOR} stop-opacity="1" />
							<stop offset="1" stop-color={GUIDE_COLOR} stop-opacity="0" />
						</linearGradient>
					</Show>
					<Show when={highlight() && kind() !== 'bar' ? hovered() : undefined}>
						{(point) => (
							<clipPath id={clipId}>
								<rect
									x={String(Math.max(0, point().x - slot()))}
									width={String(slot() * 2)}
									height={String(height())}
								/>
							</clipPath>
						)}
					</Show>
				</defs>
				<g data-sparkline-entrance="">
					<g
						style={{
							opacity: highlight() ? String(inactiveOpacity()) : '1',
						}}
					>
						<Show when={kind() !== 'line'}>
							<path
								d={baseFill()}
								data-sparkline-fill=""
								fill={
									kind() === 'bar' || props.fill === 'solid'
										? color()
										: `url(#${fillId})`
								}
								fill-opacity={
									kind() === 'area' && props.fill === 'solid'
										? String(props.fillOpacity ?? 0.3)
										: undefined
								}
							/>
						</Show>
						<Show when={kind() !== 'bar'}>
							<path
								d={baseStroke()}
								data-sparkline-stroke=""
								fill="none"
								stroke={color()}
								stroke-width={String(strokeWidth())}
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</Show>
					</g>
					<Show when={highlight() ? hovered() : undefined}>
						{(point) => (
							<Show
								when={kind() === 'bar'}
								fallback={
									<path
										d={baseStroke()}
										fill="none"
										stroke={color()}
										stroke-width={String(strokeWidth())}
										stroke-linecap="round"
										stroke-linejoin="round"
										clip-path={`url(#${clipId})`}
										data-sparkline-highlight=""
									/>
								}
							>
								<path
									data-sparkline-highlight=""
									d={buildSparklineBarSegment(
										point().x,
										sparklineBarWidth(slot(), props.barGap ?? 2),
										point().y,
										layout().baselineY,
										props.barRadius ?? 1,
									)}
									fill={color()}
								/>
							</Show>
						)}
					</Show>
					<Show when={!active() && props.endDot ? end() : undefined}>
						{(endPoint) => (
							<circle
								cx={String(endPoint().x)}
								cy={String(endPoint().y)}
								r="2.5"
								fill={color()}
							/>
						)}
					</Show>
				</g>
				<g
					data-sparkline-guide=""
					aria-hidden="true"
					transform={initialGuideTransform}
					class={active() ? undefined : 'gc-sparkline-hidden'}
				>
					<Show when={variant() === 'gradient'}>
						<rect
							x="-0.5"
							y="0"
							width="1"
							height={String(height())}
							fill={`url(#${guideId})`}
						/>
					</Show>
					<Show when={variant() === 'solid' || variant() === 'dashed'}>
						<line
							x1="0"
							x2="0"
							y1={String(padding().top / 2)}
							y2={String(height() - padding().bottom / 2)}
							stroke={GUIDE_COLOR}
							stroke-width="1"
							stroke-dasharray={variant() === 'dashed' ? '2 2' : undefined}
						/>
					</Show>
					<Show when={props.dot !== false}>
						<circle
							data-sparkline-dot=""
							cy={initialDotCy}
							r="3.5"
							fill={color()}
							stroke="var(--chart-background)"
							stroke-width="1.5"
						/>
					</Show>
				</g>
			</svg>
			<Show when={props.overlay !== undefined}>
				{props.overlay?.(chartState)}
			</Show>
		</div>
	)
}
