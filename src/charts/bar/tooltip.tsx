// Ported from bklit-tanstack-charts (MIT) migrated/charts/bar/tooltip.tsx at 9bdabac.
// bklit's bar tooltip (category title + dot / label / value rows) as the native tooltip body.
import type { JSX } from '@solidjs/web'
import type { ChartPoint } from '@tanstack/charts'

import { Show } from 'solid-js'

import type { AnyPoint } from '../erased-types'

import { tooltipRows } from '../tooltip/tooltip-body'
import { TooltipContent } from '../tooltip/tooltip-primitives'

interface BarTooltipOptions {
	readonly order: readonly string[]
	readonly colors: Readonly<Record<string, string>>
	/** Horizontal bars carry the value on x and the category on y. */
	readonly horizontal?: boolean
}

export function BarTooltipBody<TDatum>(props: {
	readonly points: readonly ChartPoint<TDatum>[]
	readonly options: BarTooltipOptions
}): JSX.Element {
	const model = () => {
		const { points, options } = props
		const oriented =
			options.horizontal === true
				? points.map((p) => ({ ...p, xValue: p.yValue, yValue: p.xValue }))
				: points
		if (oriented.length === 0) {
			return null
		}
		const rows = tooltipRows(
			oriented as readonly AnyPoint[],
			undefined,
			options.colors,
		).sort(
			(a, b) => options.order.indexOf(a.label) - options.order.indexOf(b.label),
		)
		return {
			rows,
			title: String(oriented[0]!.xValue),
		}
	}
	return (
		<Show when={model()}>
			{(m) => <TooltipContent rows={m().rows} title={m().title} />}
		</Show>
	)
}
