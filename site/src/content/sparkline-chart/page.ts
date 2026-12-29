import type { DocPageData } from '../types'

import { EFFECT_UI } from '../charts/api'
import Kinds from './examples/kinds'
import kinds from './examples/kinds.tsx?code'
import Styles from './examples/styles'
import styles from './examples/styles.tsx?code'
import Synced from './examples/synced'
import synced from './examples/synced.tsx?code'

const page: DocPageData = {
	intro: `${EFFECT_UI} Its geometry derives from bklit-ui's sparkline (MIT © uixmat).`,
	sections: [
		{
			title: 'Kinds',
			text: "`kind` is `'area'`, `'line'` or `'bar'`; `data` is `{ label, value }` points in order. Without `width` the sparkline fills its parent. Scrub with the pointer, or focus it and use the arrow keys, Home and End. `endDot` rests a dot on the last point; `yDomain` pins either end of the y range (`null` fits it).",
			example: { Component: Kinds, code: kinds },
		},
		{
			title: 'Synchronized',
			text: '`hoverIndex` and `onHoverChange` share the scrubbed point across a group, so every row shows the same day.',
			example: { Component: Synced, code: synced },
		},
		{
			title: 'Curves, fills and motion',
			text: '`curve` (`monotone`, `linear`, `natural`, `step`), `fill` (`gradient` or `solid`), and `crosshair` (`dashed`, `solid`, `gradient` or `false`) set the look. A `null` value leaves a gap. `springConfig` tunes the crosshair spring; `hoverTransition={false}` makes it jump.',
			example: { Component: Styles, code: styles },
		},
	],
	design: `- The crosshair and the dot follow the pointer on a spring (stiffness 300, damping 30), so scrubbing feels continuous rather than stepped.
- Hover dims the series to half (0.4 for bars) and highlights the segment or bar under the pointer.
- The entrance is a clip-path reveal (900ms, \`cubic-bezier(0.85, 0, 0.15, 1)\`); new data interpolates the path over 500ms.`,
	api: [
		{
			name: 'SparklineChart',
			description:
				'Forwards native attributes (`id`, `data-*`, handlers) to its host.',
			props: [
				{
					name: 'data',
					type: 'readonly SparklineDatum[]',
					description:
						'`{ label, value }` points; a `null` value leaves a gap.',
				},
				{
					name: 'kind, curve, fill',
					type: "'line' | 'area' | 'bar', SparklineCurve, 'gradient' | 'solid'",
					default: "'line', 'monotone', 'gradient'",
					description: 'Geometry, interpolation and area fill.',
				},
				{
					name: 'color, strokeWidth, fillOpacity',
					type: 'string, number, number',
					default: 'line primary, 1.5, 0.3',
					description: 'Paint.',
				},
				{
					name: 'height, width, padding, yDomain',
					type: 'number, number, number | object, [min, max]',
					default: '32, fills, 4 (2 for bars), fit',
					description: 'Size and plot range.',
				},
				{
					name: 'barGap, barRadius',
					type: 'number',
					default: '2, 1',
					description: 'Bar spacing and outer-corner radius.',
				},
				{
					name: 'crosshair, dot, endDot, showHighlight, inactiveOpacity',
					type: "'dashed' | 'solid' | 'gradient' | false, boolean…",
					description:
						'The hover guide, its dot, the resting end dot and the dimming.',
				},
				{
					name: 'interactive, hoverIndex, onHoverChange',
					type: 'boolean, number | null, (index) => void',
					description: 'Pointer and keyboard scrubbing, controlled or not.',
				},
				{
					name: 'animate, animationDuration, animationEasing, dataTransitionDuration',
					type: 'boolean, number, string, number',
					default: 'true, 900, …, 500',
					description: 'Entrance and data-change motion.',
				},
				{
					name: 'hoverTransition, springConfig',
					type: 'boolean, { stiffness, damping }',
					default: 'true, 300 / 30',
					description: 'The hover spring.',
				},
				{
					name: 'ariaLabel',
					type: 'string',
					description:
						'Defaults to a summary of the points, endpoints and change.',
				},
			],
		},
	],
}

export default page
