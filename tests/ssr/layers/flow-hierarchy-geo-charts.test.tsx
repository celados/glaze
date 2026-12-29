import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { expect, test } from 'vitest'

import { ChoroplethChart } from '../../../src/components/choropleth-chart'
import { SankeyChart } from '../../../src/components/sankey-chart'
import { SunburstChart } from '../../../src/components/sunburst-chart'

const render = (component: (props: never) => unknown, props: object) =>
	renderToString(() => createComponent(component as never, props as never))

test('sankey server-renders its SVG flows, nodes and labels', () => {
	const html = render(SankeyChart, {
		data: {
			links: [
				{ source: 0, target: 1, value: 4200 },
				{ source: 1, target: 2, value: 2100 },
			],
			nodes: [
				{ category: 'source', name: 'Organic' },
				{ category: 'landing', name: 'Blog' },
				{ category: 'outcome', name: 'Converted' },
			],
		},
		link: true,
		node: true,
		tooltip: true,
	})
	expect(html).toContain('data-gc-chart="sankey"')
	expect(html).toContain('sankey:flow')
	expect(html).toContain('Organic')
})

test('sunburst server-renders its stage, sectors and hint', () => {
	const html = render(SunburstChart, {
		center: true,
		data: {
			children: [
				{
					children: [
						{ name: 'App', value: 40 },
						{ name: 'Lib', value: 25 },
					],
					name: 'Src',
				},
				{ name: 'Docs', value: 20 },
			],
			name: 'Files',
		},
		hint: true,
		labels: true,
		size: 360,
	})
	expect(html).toContain('bk-sb-stage')
	expect(html).toContain('bk-sb-hint')
	expect(html).toContain('Click a segment to zoom in')
})

test('choropleth server-renders its features and graticule', () => {
	const html = render(ChoroplethChart, {
		data: {
			features: [
				{
					geometry: {
						coordinates: [
							[
								[-10, 40],
								[10, 40],
								[10, 50],
								[-10, 50],
								[-10, 40],
							],
						],
						type: 'Polygon',
					},
					properties: { name: 'Region A' },
					type: 'Feature',
				},
			],
			type: 'FeatureCollection',
		},
		feature: { fill: 'var(--chart-scale-03)' },
		graticule: true,
		tooltip: true,
	})
	expect(html).toContain('data-gc-chart="choropleth"')
	expect(html).toContain('gc-choro-features')
	expect(html).toContain('gc-choro-graticule')
})
