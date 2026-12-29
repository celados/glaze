// Ported from bklit-tanstack-charts (MIT) migrated/charts/scatter-chart.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'
import type { ScaleLinear, ScaleTime } from 'd3-scale'

import { isServer } from '@solidjs/web'
import { motion } from '@tanstack/charts/motion'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	isHydrating,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import type { EnterTransition } from '../../motion/chart/phase'
import type { ChartLineConfig, TooltipData } from '../cartesian/context-types'
import type { Row } from '../cartesian/series'
import type { AnyPoint } from '../erased-types'
import type { RevealClock } from '../size/parent-size-arm'
import type { StyleInput } from '../style'
import type { ChildTable } from '../table'
import type { ChartMargin } from '../theme'
import type { ScatterLayerProps } from './scatter-table'

import { parseEasing } from '../../motion/chart/easing'
import { toEaseFn } from '../../motion/chart/enter-transition'
import { writeFocusHost } from '../../motion/chart/host-write'
import { HoverOverlay } from '../../motion/chart/hover-overlay'
import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { createFocusRow } from '../cartesian/chart-context-focus'
import {
	primaryYScale,
	timeScale,
	tooltipDataOf,
	yScalesOf,
} from '../cartesian/context-bridge'
import {
	OWN_PILL_NAMES,
	pillTickStaticCss,
	syncPillHost,
} from '../cartesian/date-pill'
import { createOverlayStore, useOverlayStore } from '../cartesian/focus-layer'
import { focusEmptyHiddenCss } from '../cartesian/gate-css'
import { toDate } from '../cartesian/series'
import { createReadyGate } from '../entrance/reveal-arm'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { measureNoText } from '../polar/measure-no-text'
import { cssOf } from '../style'
import {
	bklitSurfaceStyle,
	DEFAULT_ANIMATION_MS,
	DEFAULT_MARGIN,
	parseAspectRatio,
} from '../theme'
import { BklitTooltipBody } from '../tooltip/tooltip-body'
import { useInteractionHandle, usePressGuard } from '../touch-focus'
import {
	buildScatterDefinition,
	createSizeStore,
	SCATTER_HOVER_CSS,
} from './definition'

/** Lifecycle phase reported by `ScatterChart`'s `onPhaseChange`: `"revealing"` while the points enter, `"ready"` once the chart is interactive. */
export type ScatterChartPhase = 'loading' | 'revealing' | 'ready'

/** Reactive chart state passed to `ScatterShell`'s `overlay` render function. */
export interface ScatterChartState {
	/** The rows currently plotted. */
	readonly data: () => readonly Row[]
	/** Host container width in px. */
	readonly width: () => number
	/** Host container height in px. */
	readonly height: () => number
	/** Inner plot area width in px. */
	readonly innerWidth: () => number
	/** Inner plot area height in px. */
	readonly innerHeight: () => number
	/** Resolved margins around the plot area in px. */
	readonly margin: () => ChartMargin
	/** Maps a `Date` to an x pixel inside the plot area. */
	readonly xScale: () => ScaleTime<number, number>
	/** Primary (`"left"`) y scale mapping data values to plot y pixels. */
	readonly yScale: () => ScaleLinear<number, number>
	/** Y scale for every axis, keyed by `yAxisId`. */
	readonly yScales: () => Readonly<Record<string, ScaleLinear<number, number>>>
	/** Reads the x `Date` from a data row. */
	readonly xAccessor: (row: Row) => Date
	/** Focused/hovered row index, or `null`. */
	readonly focusedIndex: () => number | null
	/** Focused row, index, plot `x` and per-series `yPositions`, or `null`. */
	readonly tooltipData: () => TooltipData | null
	/** Programmatically focuses data row `index`, or clears focus for `null`. */
	readonly focusRow: (index: number | null) => void
	/** `true` once the entrance animation has finished. */
	readonly isLoaded: () => boolean
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface ScatterShellProps {
	readonly data: readonly Row[]
	readonly table: ChildTable
	readonly xDataKey?: string
	readonly animationDuration?: number
	readonly margin?: Partial<ChartMargin>
	readonly aspectRatio?: string
	readonly class?: string
	readonly style?: StyleInput
	readonly onPhaseChange?: (phase: ScatterChartPhase) => void
	readonly animationEasing?: string
	readonly enterTransition?: {
		readonly duration?: number
		readonly ease?: unknown
	}
	readonly revealSignature?: string
	readonly ariaLabel?: string
	readonly ariaDescription?: string
	/** Custom overlay rendered inside the chart host with live accessors for scales and focus state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: ScatterChartState) => JSX.Element
}

/** Public data-props interface of `ScatterChart`. */
export interface ScatterChartProps
	extends Omit<ScatterShellProps, 'table' | 'overlay'>, ScatterLayerProps {}

const scatterRenderer = motion(
	erase({
		initial: 'always',
		transition: { type: 'tween', duration: 500 },
	}),
)

function ScatterShellInner(props: ScatterShellProps) {
	const xDataKey = () => props.xDataKey ?? 'date'
	const aspectRatio = () => props.aspectRatio ?? '2 / 1'
	const resolvedMargin = createMemo<ChartMargin>(
		() => ({ ...DEFAULT_MARGIN, ...props.margin }),
		{
			equals: (a, b) =>
				a.top === b.top &&
				a.right === b.right &&
				a.bottom === b.bottom &&
				a.left === b.left,
		},
	)
	const animationDuration = () => {
		const enterSeconds = props.enterTransition?.duration
		return typeof enterSeconds === 'number'
			? enterSeconds * 1000
			: (props.animationDuration ?? DEFAULT_ANIMATION_MS)
	}
	const easing = createMemo(() => {
		const easeStr = props.animationEasing
		if (easeStr === undefined || easeStr === '') {
			return toEaseFn(props.enterTransition?.ease as EnterTransition['ease'])
		}
		return parseEasing(easeStr)
	})

	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	const { interaction, onRender } = useInteractionHandle()
	usePressGuard(hostRef, interaction, true)
	const holdFocus = useKeyboardFocusHold(hostRef, () => interaction.current)
	const sizeStore = createSizeStore()
	const focusedStore = createOverlayStore<number | null>(null)

	const overlay = new HoverOverlay()
	onSettled(() => {
		host?.append(overlay.root)
		return () => {
			overlay.root.remove()
		}
	})

	const uid = `s${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const [hydrating, setHydrating] = createSignal(isServer || isHydrating())
	onSettled(() => {
		setHydrating(false)
	})

	// Two-pass mount: first pass paints grid + axes only, then `revealed` flips so the dots enter with per-datum delay.
	const [revealed, setRevealed] = createSignal(false)
	const revealClock: RevealClock = { mountedAt: null }
	onSettled(() => {
		let cancelled = false
		queueMicrotask(() => {
			if (cancelled) return
			if (revealClock.mountedAt === null) {
				revealClock.mountedAt = performance.now()
			}
			setRevealed(true)
		})
		return () => {
			cancelled = true
		}
	})

	const built = createMemo(() =>
		buildScatterDefinition({
			data: props.data,
			xKey: xDataKey(),
			table: props.table,
			margin: resolvedMargin(),
			uid: 'scatter',
			animationDuration: animationDuration(),
			easing: easing(),
			revealed: revealed(),
			revealClock,
			sizeStore,
		}),
	)

	const tooltipOptions = createMemo(() => {
		const list = built().series
		return {
			order: list.map((s) => s.dataKey),
			colors: Object.fromEntries(list.map((s) => [s.dataKey, s.tooltipColor])),
		}
	})

	const gate = createReadyGate(() => host, animationDuration, {
		onReady: () => props.onPhaseChange?.('ready'),
	})
	createEffect(revealed, (isRevealed) => {
		if (!isRevealed) return
		props.onPhaseChange?.('revealing')
		gate.arm()
	})

	const rowIndex = createMemo(
		() => new Map(props.data.map((row, i) => [row, i] as const)),
	)

	createEffect(
		() => [built(), resolvedMargin()] as const,
		([b, m]) => {
			const place = (): void => {
				const { width, height } = sizeStore.get()
				const innerWidth = Math.max(0, width - m.left - m.right)
				const innerHeight = Math.max(0, height - m.top - m.bottom)
				const [x0, x1] = b.domains.x(width)
				overlay.update(
					b.overlay,
					{
						height,
						innerWidth,
						innerHeight,
						xDomain: [x0.getTime(), x1.getTime()],
						yDomains: b.domains.y,
					},
					m,
				)
			}
			place()
			return sizeStore.subscribe(place)
		},
	)

	const dimSeries = createMemo(() => built().series.find((s) => s.dim))
	const hoverVars = createMemo(() => {
		const dim = dimSeries()
		return {
			'--gc-inactive': dim?.inactiveOpacity ?? 1,
			'--gc-blur': dim?.inactiveBlur ?? 0,
			'--gc-enter-blur': built().series[0]?.enterBlur ?? 2,
		}
	})
	const dimOn = () => dimSeries() !== undefined

	const pillStaticCss = createMemo(() => {
		const pill = built().pillTicks(1)
		return pill
			? (pillTickStaticCss(
					`[data-gc-kit="${uid}"]`,
					pill.times,
					pill.reachPx,
					OWN_PILL_NAMES,
				) ?? '')
			: ''
	})
	const emptyFocusCss = focusEmptyHiddenCss(`[data-gc-kit="${uid}"]`)

	const onFocusChange = (point: { datum: unknown; x: number } | null): void => {
		holdFocus(erase(point))
		const rows = untrack(() => props.data)
		const index = point ? (untrack(rowIndex).get(point.datum as Row) ?? -1) : -1
		focusedStore.set(index >= 0 ? index : null)
		const key = untrack(xDataKey)
		const row = index < 0 ? null : (rows[index] ?? null)
		const time =
			row === null
				? null
				: new Date(row[key] as string | number | Date).getTime()
		overlay.focus(time, row)
		const pillCss = untrack(built).pillTicks(sizeStore.get().width)
		if (host && pillCss) {
			syncPillHost(host, pillCss.times, pillCss.spanMs, pillCss.plotWidth, time)
		}
		if (host) {
			writeFocusHost(host, {
				focused: index >= 0,
				hovered: untrack(dimOn) && point !== null && index >= 0,
				liftPress: true,
			})
		}
	}

	const xAccessor = (row: Row): Date => toDate(row[untrack(xDataKey)])
	const focusRow = createFocusRow(
		() => host,
		() => interaction.current,
		(index) => {
			const row = untrack(() => props.data)[index]
			if (!row) return null
			const { width, height } = sizeStore.get()
			const m = untrack(resolvedMargin)
			const iw = Math.max(0, width - m.left - m.right)
			const ih = Math.max(0, height - m.top - m.bottom)
			const x = timeScale(untrack(built).domains.x(width), iw)(xAccessor(row))
			return { x: m.left + x, y: m.top + ih / 2 }
		},
	)
	const createChartState = (): ScatterChartState => {
		const size = useOverlayStore(sizeStore)
		const focusedIndex = useOverlayStore(focusedStore)
		const width = () => size().width
		const height = () => size().height
		const innerWidth = () =>
			Math.max(0, size().width - resolvedMargin().left - resolvedMargin().right)
		const innerHeight = () =>
			Math.max(
				0,
				size().height - resolvedMargin().top - resolvedMargin().bottom,
			)
		const xScale = createMemo(() =>
			timeScale(built().domains.x(width()), innerWidth()),
		)
		const yScales = createMemo(() =>
			yScalesOf(built().domains.y, innerHeight()),
		)
		const yScale = createMemo(() => primaryYScale(yScales(), innerHeight()))
		const lines = createMemo<ChartLineConfig[]>(() =>
			built().series.map((s) => ({
				dataKey: s.dataKey,
				stroke: s.tooltipColor,
				strokeWidth: 0,
				yAxisId: s.yAxisId,
			})),
		)
		const tooltipData = createMemo(() =>
			tooltipDataOf({
				index: focusedIndex(),
				data: props.data,
				lines: lines(),
				xScale: xScale(),
				yScales: yScales(),
				yScale: yScale(),
				xAccessor,
			}),
		)
		return {
			data: () => props.data,
			width,
			height,
			innerWidth,
			innerHeight,
			margin: resolvedMargin,
			xScale,
			yScale,
			yScales,
			xAccessor,
			focusedIndex,
			tooltipData,
			focusRow,
			isLoaded: gate.ready,
			host: () => host,
		}
	}

	const hostStyle = () =>
		cssOf({
			width: '100%',
			position: 'relative',
			...hoverVars(),
			...bklitSurfaceStyle,
			...props.style,
		})
	const look = chartLook()

	return (
		<div
			ref={(el) => {
				host = el
			}}
			class={[look.class, props.class].filter(Boolean).join(' ')}
			data-gc-chart="scatter"
			data-gc-hydrating={hydrating() ? '' : undefined}
			data-gc-kit={uid}
			{...built().gridAttrs}
			style={hostStyle()}
		>
			<style>{`${SCATTER_HOVER_CSS}${pillStaticCss()}${emptyFocusCss}`}</style>
			<Chart
				definition={erase(built().definition)}
				idPrefix={uid}
				renderer={scatterRenderer}
				aspectRatio={parseAspectRatio(aspectRatio())}
				ariaLabel={props.ariaLabel ?? 'Scatter chart'}
				ariaDescription={props.ariaDescription}
				onFocusChange={erase(onFocusChange)}
				measureText={measureNoText}
				onRender={erase(onRender)}
				renderTooltipBody={(context) => (
					<BklitTooltipBody
						points={context.points as readonly AnyPoint[]}
						options={tooltipOptions()}
					/>
				)}
			/>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}

export function ScatterShell(props: ScatterShellProps) {
	const replay = createMemo(() => ({ key: props.revealSignature ?? '' }), {
		equals: (a, b) => a.key === b.key,
	})
	return (
		<Show when={replay()} keyed>
			<ScatterShellInner {...props} />
		</Show>
	)
}
