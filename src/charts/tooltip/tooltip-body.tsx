import type { BklitTooltipCarrier } from './tooltip-carrier'
export type { BklitTooltipCarrier } from './tooltip-carrier'

// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/tooltip/tooltip-body.tsx at 9bdabac.
// bklit's tooltip look as the native tooltip's body (title + dot / label / value rows).
// The native tooltip owns positioning, portal, motion and dismissal.
import type { JSX } from '@solidjs/web'

import { Show } from 'solid-js'

import type { Band } from '../cartesian/guide-options'
import type { AnyPoint as Point } from '../erased-types'
import type { TooltipRow } from './tooltip-primitives'

import {
	bandFocusPrefix,
	bandTooltipRows,
} from '../cartesian/guide-band-interaction'
import { intFmt, weekdayDateFmt } from '../format'
import { TooltipContent } from './tooltip-primitives'

type Datum = Record<string, unknown>

export interface TooltipBodyOptions {
	readonly title?: (date: Date) => string
	readonly format?: (value: number, label: string) => string | number
	readonly rows?: (
		rows: readonly TooltipRow[],
		point: Point,
	) => readonly TooltipRow[]
	readonly content?: (args: {
		point: Point
		rows: readonly TooltipRow[]
	}) => JSX.Element
	readonly class?: string
	/** bklit `<ChartTooltip>` children: extra content below the rows. */
	readonly footer?: JSX.Element
	/** Series ids in declaration order; rows follow it. */
	readonly order?: readonly string[]
	readonly bands?: readonly Band[]
	/** Series dataKey -> stroke, for the row dots. */
	readonly colors?: Readonly<Partial<Record<string, string>>>
}

/** One row per series: the native `group-x` focus already yields one point per `z` group. */
export const tooltipRows = (
	points: readonly Point[],
	format: TooltipBodyOptions['format'],
	colors?: TooltipBodyOptions['colors'],
): TooltipRow[] => {
	const seen = new Set<string>()
	const rows: TooltipRow[] = []
	for (const p of points) {
		if (p.markId.startsWith(bandFocusPrefix)) continue
		const label = String(p.group ?? p.groupLabel)
		if (!seen.has(label)) {
			seen.add(label)
			const raw = Number(p.yValue)
			rows.push({
				color: colors?.[label] ?? p.color,
				label,
				value: format === undefined ? intFmt(raw) : format(raw, label),
			})
		}
	}
	return rows
}

const sortByOrder = (
	list: TooltipRow[],
	order: readonly string[] | undefined,
): TooltipRow[] =>
	order === undefined
		? list
		: [...list].sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label))

/** bklit's tooltip body for the focused points. Reads `points` and `options` reactively: the renderer keeps one body element and updates its points. */
export function BklitTooltipBody(props: {
	readonly points: readonly Point[]
	readonly options: TooltipBodyOptions
}): JSX.Element {
	const model = () => {
		const { points, options } = props
		if (points.length === 0) {
			return null
		}
		const primary = points[0]!
		const date =
			primary.xValue instanceof Date ? primary.xValue : new Date(primary.xValue)
		const sorted = sortByOrder(
			tooltipRows(points, options.format, options.colors),
			options.order,
		)
		const rows =
			options.rows === undefined ? sorted : options.rows(sorted, primary)
		return {
			primary,
			rows,
			title:
				options.title === undefined
					? weekdayDateFmt.format(date)
					: options.title(date),
		}
	}
	return (
		<Show when={model()}>
			{(m) => (
				<Show
					when={props.options.content !== undefined}
					fallback={
						<TooltipContent
							class={props.options.class}
							rows={m().rows}
							title={m().title}
						>
							{props.options.footer}
						</TooltipContent>
					}
				>
					{props.options.content?.({ point: m().primary, rows: m().rows })}
				</Show>
			)}
		</Show>
	)
}

/** Adapts bklit's `<ChartTooltip rows content>` signatures (data row + index) to the body options (native ChartPoint);
 * `order` / `colors` come from the chart's series. */
export const bklitTooltipOptions = (
	tooltip: BklitTooltipCarrier | undefined,
	data: readonly Datum[],
	base: Pick<TooltipBodyOptions, 'order' | 'colors' | 'bands'>,
	sourceRow?: (point: Point) => Datum | undefined,
): TooltipBodyOptions => {
	const { rows, content, footer } = tooltip ?? {}
	const className = tooltip?.class
	// SAFETY: bklit tooltips are authored over data rows, and a point's datum is the row it was built from.
	// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
	const rowOf = (point: Point): Datum =>
		sourceRow?.(point) ?? (point.datum as Datum)
	return {
		...base,
		class: className,
		footer,
		rows: (defaults, point) =>
			rows?.(rowOf(point)) ?? [
				...defaults,
				...bandTooltipRows(base.bands ?? [], rowOf(point)),
			],
		content:
			content === undefined
				? undefined
				: ({ point }) =>
						content({ point: rowOf(point), index: data.indexOf(rowOf(point)) }),
	}
}
