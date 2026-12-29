// Ported from bklit-tanstack-charts (MIT) migrated/charts/sankey/tooltip.ts at 9bdabac.
import type { JSX } from '@solidjs/web'
import type { ChartPoint } from '@tanstack/charts'

import type { FocusRow } from './data'
import type {
	SankeyData,
	SankeyLinkDatum,
	SankeyPropLink,
	SankeyPropNode,
} from './types'

import { rowOf } from './data'
import { SANKEY_LINK_POINT_MARK_ID, SANKEY_NODE_POINT_MARK_ID } from './focus'

/** Props for configuring the Sankey tooltip (`tooltip` prop on `SankeyChart`). */
export interface SankeyTooltipProps {
	/** Custom tooltip content for a node. Receives the node and its index. */
	readonly nodeContent?: (props: {
		node: SankeyPropNode
		index: number
	}) => JSX.Element
	/** Custom tooltip content for a link. Receives the link and its index. */
	readonly linkContent?: (props: {
		link: SankeyPropLink
		index: number
	}) => JSX.Element
	/**
	 * Formats the values in the default tooltip.
	 * @default integer formatting
	 */
	readonly formatValue?: (value: number) => string
	/** Additional class name for the tooltip. */
	readonly class?: string
}

interface SankeyTooltipContent {
	readonly rows: readonly {
		readonly color: string
		readonly label: string
		readonly value: string
	}[]
	readonly title: string
}

const endName = (
	end: FocusRow['sourceNode'],
	key: number | undefined,
): string => end?.data?.name ?? `Node ${key}`

export const sankeyTooltipContent =
	(formatValue: (value: number) => string) =>
	(points: readonly ChartPoint[]): SankeyTooltipContent => {
		const point = points.at(0)
		const row = rowOf(point)
		if (point?.markId === SANKEY_LINK_POINT_MARK_ID) {
			const title = `${endName(row.sourceNode, row.sourceKey)} → ${endName(row.targetNode, row.targetKey)}`
			return {
				rows: [
					{
						color: 'var(--chart-foreground-muted)',
						label: 'Flow',
						value: formatValue(row.data?.value ?? 0),
					},
				],
				title,
			}
		}
		return {
			rows: [
				{
					color: 'var(--chart-line-primary)',
					label: 'Sessions',
					value: formatValue(row.value ?? 0),
				},
			],
			title: row.data?.name ?? `Node ${point?.datumIndex ?? 0}`,
		}
	}

interface SankeyTooltipBodyProps {
	readonly data: SankeyData
	readonly config: SankeyTooltipProps | undefined
	readonly points: readonly ChartPoint[]
	readonly defaultBody: JSX.Element
}

// Custom tooltip bodies (nodeContent / linkContent) ride the native tooltip's body slot.
// Always a body renderer: the native body wrapper carries the shared bklit panel + spring enter (chart.css).
export function SankeyTooltipBody(props: SankeyTooltipBodyProps) {
	const body = () => {
		const point = props.points.at(0)
		const row = rowOf(point)
		if (
			point?.markId === SANKEY_LINK_POINT_MARK_ID &&
			props.config?.linkContent
		) {
			// SAFETY: a link point's datum is the sankey link row, a SankeyLinkDatum.
			const link = row.data as SankeyLinkDatum
			const index = row.data ? props.data.links.indexOf(link) : 0
			return props.config.linkContent({ index, link: { ...link, index } })
		}
		if (
			point?.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) === true &&
			props.config?.nodeContent
		) {
			const index = row.key ?? 0
			return props.config.nodeContent({
				index,
				node: {
					...props.data.nodes[index],
					index,
					name: props.data.nodes[index]?.name ?? '',
					value: row.value,
				},
			})
		}
		return props.defaultBody
	}
	return <>{body()}</>
}
