// Data props -> ChildTable and series paint order for ComposedChart.
import type { CartesianSeriesEntry } from '../cartesian/cartesian-table'
import type { ChildTable } from '../table'
import type { ComposedChartProps } from './types'

import { cartesianTable } from '../cartesian/cartesian-table'
import { tableOf } from '../table'

/** Compiles ComposedChart data props into a ChildTable (`cartesianTable` + `seriesBar` entries). */
export function composedTable(props: ComposedChartProps): ChildTable {
	const seriesEntries: CartesianSeriesEntry[] = [
		...(props.areas ?? []).map((a): CartesianSeriesEntry => ['area', a]),
		...(props.lines ?? []).map((l): CartesianSeriesEntry => ['line', l]),
	]
	const base = cartesianTable(props, seriesEntries)
	const barEntries = (props.bars ?? []).map((b) => ['seriesBar', b] as const)
	if (barEntries.length === 0) return base
	const entries: [string, object | undefined][] = []
	for (const [role, list] of base) {
		for (const item of list) {
			entries.push([role, item])
		}
	}
	for (const [role, item] of barEntries) {
		entries.push([role, item])
	}
	return tableOf(entries)
}

/** Paint, tooltip and legend order of series `dataKey`s. */
export function composedOrder(props: ComposedChartProps): string[] {
	if (props.seriesOrder !== undefined) {
		return [...props.seriesOrder]
	}
	const keys: string[] = []
	const add = (key: string): void => {
		if (key !== '' && !keys.includes(key)) keys.push(key)
	}
	for (const a of props.areas ?? []) add(a.dataKey)
	for (const b of props.bars ?? []) add(b.dataKey)
	for (const l of props.lines ?? []) add(l.dataKey)
	return keys
}
