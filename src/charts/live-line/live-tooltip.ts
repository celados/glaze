// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/live-tooltip.ts at 9bdabac.
import type { JSX } from '@solidjs/web'
import type { ChartTooltipBodyTarget } from '@tanstack/charts'

import { createMemo } from 'solid-js'

import type { AnyPoint } from '../erased-types'
import type { TooltipBodyOptions } from '../tooltip/tooltip-body'
import type { ChartTooltipProps } from '../types'

import { liveRowOf } from './definition'

/** bklit commits its live tooltip only when `liveTooltipKey` changes: cursor x and the line's y there, each rounded to a pixel (live-line-chart.tsx:219-227), checked once per frame (:403-421 via :271-284),
 * so the value text holds until the line moves a pixel. The tooltip body store takes a new target only when that key changes (Chart `tooltipEqual`), as bklit's `tooltipData` state does. */
type BodyTarget = ChartTooltipBodyTarget

export const liveTooltipEqual = (a: BodyTarget, b: BodyTarget): boolean => {
	const p = a.points.at(0)
	const q = b.points.at(0)
	if (
		p === undefined ||
		q === undefined ||
		a.points.length !== b.points.length
	) {
		return false
	}
	if (a.element !== b.element || a.pinned !== b.pinned) {
		return false
	}
	return (
		Math.round(p.x) === Math.round(q.x) && Math.round(p.y) === Math.round(q.y)
	)
}

interface UseLiveTooltipOptionsArgs {
	readonly formatTime: (time: number) => string
	readonly formatValue: (value: number) => string
	readonly dataKey: string
	readonly stroke: string
	readonly tooltipCfg: ChartTooltipProps | undefined
}

/** The kit tooltip body's options: bklit's time title and value format, and the card's `content` fed the focused x and its y. */
export function useLiveTooltipOptions(
	args: () => UseLiveTooltipOptionsArgs,
): () => TooltipBodyOptions {
	return createMemo(() => {
		const {
			formatTime,
			formatValue,
			dataKey: key,
			stroke: momentumStroke,
			tooltipCfg,
		} = args()
		return {
			title: (d: Date): string => formatTime(d.getTime()),
			format: (v: number): string => formatValue(v),
			colors: { [key]: momentumStroke },
			content: tooltipCfg?.content
				? ({ point }: { point: AnyPoint }): JSX.Element => {
						const row = liveRowOf(point)
						// The focused x, not the datum reference: the datum can lag a roll behind while the x follows it.
						const t =
							point.xValue instanceof Date
								? point.xValue.getTime()
								: (row?.t ?? 0)
						const v = typeof point.yValue === 'number' ? point.yValue : 0
						return tooltipCfg.content?.({
							point: { date: new Date(t), time: t / 1000, [key]: v, value: v },
							index: 0,
						})
					}
				: undefined,
		}
	})
}
