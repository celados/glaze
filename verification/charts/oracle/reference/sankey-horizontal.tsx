'use client'
// Reference side of the `sankey-horizontal` oracle case: default horizontal labels on the compact usage dataset (lib/chart-docs/sankey.ts).
import {
	SankeyChart,
	SankeyLink,
	SankeyNode,
	SankeyTooltip,
} from '@showcase/migrated-charts'

import { sankeyCompactData } from '../fixtures/sankey'

const COMPACT = sankeyCompactData()

export default function SankeyHorizontal() {
	return (
		<div
			className="oracle-box"
			style={{
				WebkitFontSmoothing: 'antialiased',
				textRendering: 'optimizeLegibility',
			}}
		>
			<SankeyChart data={COMPACT}>
				<SankeyLink />
				<SankeyNode />
				<SankeyTooltip />
			</SankeyChart>
		</div>
	)
}
