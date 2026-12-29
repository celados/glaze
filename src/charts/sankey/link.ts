// Ported from bklit-tanstack-charts (MIT) migrated/charts/sankey/link.ts at 9bdabac.
import type { JSX } from '@solidjs/web'

import type { SankeyPropLink, SankeyPropNode } from './types'

/** Props for configuring Sankey links (`link` prop on `SankeyChart`). */
export interface SankeyLinkProps {
	/** Solid color for all links. Overrides the gradient. */
	readonly stroke?: string
	/**
	 * Opacity of the links.
	 * @default 0.5
	 */
	readonly strokeOpacity?: number
	/**
	 * Opacity of links not connected to the hovered node or link.
	 * @default 0.1
	 */
	readonly fadedOpacity?: number
	/**
	 * Paint each link with a gradient from its source color to its target color.
	 * @default true
	 */
	readonly useGradient?: boolean
	/** Returns the color of a node, used for the gradient ends. */
	readonly getNodeColor?: (node: SankeyPropNode, index: number) => string
	/** Returns a solid color per link. Overrides the gradient. */
	readonly getLinkColor?: (link: SankeyPropLink, index: number) => string
	/** Pattern definitions (SVG `<pattern>` elements) that links can reference by id through `getLinkPattern`. */
	readonly patterns?: JSX.Element
	/** Returns the id of a pattern to fill a link with, or `null`/`undefined` to use the gradient or solid color. A pattern wins over `stroke` and `getLinkColor`. */
	readonly getLinkPattern?: (
		link: SankeyPropLink,
		index: number,
	) => string | null | undefined
}
