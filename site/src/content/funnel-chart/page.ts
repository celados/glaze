import type { DocPageData } from '../types'

import { BKLIT, hoverProps } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: 'Stages run from widest to narrowest. Each shows its value (`displayValue` when given), its share of the first stage and its name; `layers` draws the halo rings around each segment. Hover a stage to pop it out.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` runs top to bottom. `edges="straight"` drops the curves, `grid` adds background bands, and `labelLayout="grouped"` stacks the labels together, placed by `labelAlign`.',
			example: { Component: Vertical, code: vertical },
		},
	],
	design: `- Stages enter one after another (0.12s apart, \`staggerDelay\`), 4px apart (\`gap\`).
- Each segment is the innermost of \`layers\` concentric shapes; the outer rings are lighter halos of the same color.
- Hover pops the stage outward and dims the rest.`,
	api: [
		{
			name: 'FunnelChart',
			props: [
				{
					name: 'data',
					type: 'readonly FunnelStage[]',
					description:
						'`{ label, value, displayValue?, color?, gradient? }` per stage.',
				},
				{
					name: 'orientation',
					type: "'horizontal' | 'vertical'",
					default: "'horizontal'",
					description: 'Left to right, or top to bottom.',
				},
				{
					name: 'color, layers',
					type: 'string, number',
					default: "'var(--chart-1)', 3",
					description: 'Stage color, and how many halo rings each stage draws.',
				},
				{
					name: 'showValues, showPercentage, showLabels',
					type: 'boolean',
					default: 'true',
					description: 'What each stage shows.',
				},
				{
					name: 'formatValue, formatPercentage',
					type: '(n: number) => string',
					description: 'Value and percentage formats.',
				},
				{
					name: 'edges, gap, staggerDelay',
					type: "'curved' | 'straight', number, number",
					description:
						'Segment joins, the gap in px, the entrance stagger in seconds.',
				},
				{
					name: 'labelLayout, labelOrientation, labelAlign',
					type: "'spread' | 'grouped', …",
					description: 'Spread apart in the segment, or grouped and aligned.',
				},
				{
					name: 'grid',
					type: 'boolean | FunnelGridOptions',
					default: 'false',
					description: 'Background bands and grid lines.',
				},
				{
					name: 'renderPattern',
					type: '(id, color) => JSX.Element',
					description:
						'A `<pattern>` that paints the innermost ring of each stage.',
				},
				...hoverProps('stage'),
			],
		},
	],
}

export default page
