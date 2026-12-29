// Ported from bklit-tanstack-charts (MIT) migrated/charts/composed/use-composed-build.ts at 9bdabac.
import type { ChartDefinition } from '@tanstack/charts'

import { createMemo } from 'solid-js'

import type { GuideLayer } from '../cartesian/guide-options'
import type { CartesianSpec } from '../cartesian/input'
import type { PlotSize, PlotSnapshot } from '../cartesian/plot-size'
import type { resolveSeries, Row } from '../cartesian/series'
import type { ChartMargin } from '../theme'
import type { ChartDatum } from '../types'
import type { BarLayoutInput, SeriesBarSpec } from './bars'

import {
	bklitYDomain,
	buildCartesianDefinition,
	SINGLE_TIME_SPAN_MS,
} from '../cartesian/definition'
import { guideBandValues } from '../cartesian/guide-marks'
import { DEFAULT_Y_AXIS_ID } from '../cartesian/series'
import { createDataUpdateStep } from '../cartesian/use-data-update-step'
import { erase } from '../erased-types'
import { propsFor } from '../table'
import { barYValues, buildBarDots, buildBarMarks, seriesBarWidth } from './bars'
import { dateValue, stringValue } from './narrow'
import { plotFocusOf } from './plot-focus'
import { orderSeriesMarks } from './series-order'

const NONE: never[] = []

interface ComposedBuildInput {
	readonly data: readonly ChartDatum[]
	readonly xDataKey: string
	readonly table: Parameters<typeof resolveSeries>[0]
	readonly series: ReturnType<typeof resolveSeries>
	readonly bars: readonly SeriesBarSpec[]
	readonly order: readonly string[]
	readonly margin: Readonly<ChartMargin>
	readonly uid: string
	readonly duration: number
	readonly aspectRatio: string
	readonly barSize?: number
	readonly maxBarSize?: number
	readonly barGap: number
	readonly stacked: boolean
	readonly stackGap: number
	readonly entered: boolean
	/** Read by the bar mark `motion` during the render that flips `entered`. */
	readonly growing: { readonly current: number | null }
	/** Receives every build TanStack's draw makes (see `buildCartesianDefinition`). */
	readonly onBuilt: (snapshot: PlotSnapshot) => void
}

interface ComposedBuild {
	readonly definition: () => ChartDefinition<Row, Date, number>
	readonly settle: () => void
}

/** The composed definition: kit lines/areas plus rect bars, in paint order, with the plot-rect focus. Everything that depends on the plot size resolves inside TanStack's draw. */
export function createComposedBuild(
	getInput: () => ComposedBuildInput,
): ComposedBuild {
	const update = createDataUpdateStep(() => {
		const i = getInput()
		return {
			data: i.data,
			deps: [
				i.xDataKey,
				i.table,
				i.series,
				i.bars,
				i.order,
				i.margin,
				i.uid,
				i.duration,
				i.aspectRatio,
				i.barSize,
				i.maxBarSize,
				i.barGap,
				i.stacked,
				i.stackGap,
				i.entered,
			],
		}
	})
	let settleDraw: (() => void) | undefined
	const definition = createMemo(() => {
		const {
			data,
			xDataKey,
			table,
			series,
			bars,
			order,
			margin,
			uid,
			duration,
			barSize,
			maxBarSize,
			barGap,
			stacked,
			stackGap,
			entered,
			growing,
			onBuilt,
		} = getInput()
		const sequence = update.sequence()
		const { step, from } = sequence
		const barKeys = bars.map((b) => b.dataKey)
		const barValues = barYValues(data, barKeys, stacked)
		const seriesValues = series.flatMap((s) =>
			data.map((row) => Number(row[s.dataKey])),
		)
		const yDomain =
			from?.[DEFAULT_Y_AXIS_ID] ??
			bklitYDomain([
				...seriesValues.filter(Number.isFinite),
				...barValues,
				...(guideBandValues(propsFor<GuideLayer>(table, 'guide'), data).get(
					DEFAULT_Y_AXIS_ID,
				) ?? []),
			])
		const times = data.map((row) => dateValue(row[xDataKey]).getTime())
		const spread = Math.max(...times) - Math.min(...times)
		const span = spread > 0 ? spread : SINGLE_TIME_SPAN_MS
		const tooltipProps = propsFor<{
			showDots?: boolean
			dotSize?: number
			dotStrokeWidth?: number
			dotColor?: unknown
		}>(table, 'tooltip').at(0)
		const dots =
			tooltipProps !== undefined && tooltipProps.showDots !== false
				? {
						radius: tooltipProps.dotSize ?? 5,
						strokeWidth: tooltipProps.dotStrokeWidth ?? 2,
						color: stringValue(tooltipProps.dotColor),
					}
				: false
		const barPad = (innerWidth: number): number => {
			if (bars.length === 0) {
				return 0
			}
			const barWidth = seriesBarWidth({
				innerWidth,
				dataLength: data.length,
				seriesCount: bars.length,
				barSize,
				maxBarSize,
				gap: barGap,
				stacked,
			})
			return Math.ceil(
				(stacked || bars.length <= 1
					? barWidth
					: bars.length * barWidth + (bars.length - 1) * barGap) / 2,
			)
		}
		const layoutOf = ({
			innerWidth,
			innerHeight,
		}: PlotSize): BarLayoutInput => ({
			data,
			xKey: xDataKey,
			bars,
			innerWidth,
			innerHeight: Math.max(0, innerHeight),
			xSpanMs: span,
			yDomain,
			barSize,
			maxBarSize,
			barGap,
			stacked,
			stackGap,
			animationDuration: duration,
			entered,
			glide: step === 'glide',
			growingSince: () => growing.current,
			dots,
		})
		const barMarks = (size: PlotSize) => buildBarMarks(layoutOf(size))
		const barDots = (size: PlotSize) => buildBarDots(layoutOf(size))
		const spec: CartesianSpec = {
			updateStep: step,
			yDomainFrom: from,
			data,
			xKey: xDataKey,
			table,
			series,
			margin,
			uid,
			animationDuration: duration,
			wipe: {
				ms: duration,
				progress: () => (duration > 0 && !entered ? 0 : 1),
				pad: ({ innerWidth }) => barPad(innerWidth),
				armedAt: growing,
			},
			extraMarks: barMarks,
			extraDots: barDots,
			extraXValues: NONE,
			extraYValues: barValues,
			extraGradients: NONE,
			renderTooltipEnabled: true,
			orderMarks: (marks) => erase(orderSeriesMarks(erase(marks), order)),
			focusOf: (size) => plotFocusOf(margin, size),
		}
		return buildCartesianDefinition(spec, (snapshot) => {
			settleDraw = () => update.settle(sequence, snapshot.built)
			onBuilt(snapshot)
		})
	})
	return { definition, settle: () => settleDraw?.() }
}
