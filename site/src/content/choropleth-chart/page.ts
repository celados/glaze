import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Shaded from './examples/shaded'
import shaded from './examples/shaded.tsx?code'

const page: DocPageData = {
	intro: `${BKLIT} The examples inline six rough continent outlines; a real map passes a GeoJSON \`FeatureCollection\` of countries or regions (convert TopoJSON first, for example with \`topojson-client\`'s \`feature()\`).`,
	sections: [
		{
			title: 'Basic',
			text: '`data` is a GeoJSON `FeatureCollection`, one feature per region with a `name` property, drawn on a Mercator projection; `center` (`[longitude, latitude]`) frames it. `feature` sets the fill and stroke; `tooltip` names the hovered region. `zoomEnabled` adds wheel, pinch and drag zoom and pan.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Shaded by data',
			text: "`feature.getFeatureColor` returns each region's color, here one of the `--chart-scale-*` steps by value; `tooltip.getFeatureValue` and `valueLabel` add the value to the tooltip. `graticule` draws latitude and longitude lines behind the map.",
			example: { Component: Shaded, code: shaded },
		},
	],
	design: `- Regions fade in on entrance (800ms, \`animationDuration\`), and replay after hydration.
- Hover raises the region's stroke and dims the others to \`fadedOpacity\`.
- Without a \`scale\` the projection scales with the chart's width, centred on \`[0, 20]\`.`,
	api: [
		{
			name: 'ChoroplethChart',
			props: [
				{
					name: 'data',
					type: 'FeatureCollection',
					description:
						'GeoJSON features, one per region; TopoJSON is not read.',
				},
				{
					name: 'feature',
					type: 'ChoroplethFeatureProps | boolean',
					description:
						'`fill`, `stroke`, `strokeWidth`, `fadedOpacity`, `getFeatureColor`, `patterns` and `getFeaturePattern`.',
				},
				{
					name: 'tooltip',
					type: 'ChoroplethTooltipProps | boolean',
					description:
						'`getFeatureName`, `getFeatureValue`, `valueLabel`, `formatValue`, or your own `content`.',
				},
				{
					name: 'graticule',
					type: 'ChoroplethGraticuleProps | boolean',
					description: 'Latitude and longitude lines behind the features.',
				},
				{
					name: 'scale, center, translate',
					type: 'number, [lon, lat], [x, y]',
					default: '—, [0, 20], —',
					description: 'The Mercator projection.',
				},
				{
					name: 'zoomEnabled, zoomMin, zoomMax, initialZoom',
					type: 'boolean, number, number, TransformMatrix',
					default: 'false, 0.5, 4',
					description: 'Wheel, pinch and drag zoom and pan.',
				},
				{
					name: 'aspectRatio, margin',
					type: 'string, Partial<Margin>',
					default: "'16 / 9', 0",
					description: 'Shape and space around the map.',
				},
				{
					name: 'animationDuration, enterTransition, revealSignature',
					type: 'number, EnterTransition, string',
					description: 'The entrance, and a key that replays it.',
				},
			],
		},
	],
}

export default page
