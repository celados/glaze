import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { expect, test } from 'vitest'

import { SparklineChart } from '../../../src/components/sparkline-chart'

const render = (component: (props: never) => unknown, props: object) =>
	renderToString(() => createComponent(component as never, props as never))

test('sparkline chart server-renders its SVG geometry and host contract', () => {
	const html = render(SparklineChart, {
		id: 'ssr-revenue',
		ariaLabel: 'Revenue trend',
		kind: 'area',
		data: [
			{ label: 'Day 1', value: 100 },
			{ label: 'Day 2', value: 150 },
			{ label: 'Day 3', value: 120 },
		],
		height: 40,
		width: 200,
	})
	expect(html).toContain('data-gc-sparkline="ssr-revenue"')
	expect(html).toContain('aria-label="Revenue trend"')
	expect(html).toContain('viewBox="0 0 200 40"')
	expect(html).toContain('data-sparkline-stroke')
	expect(html).toContain('data-sparkline-fill')
	expect(html).toContain('height:40px')
	expect(html).toContain('width:200px')
})

test('sparkline chart server-renders real initial guide and dot coordinates for a controlled hoverIndex', () => {
	const html = render(SparklineChart, {
		id: 'ssr-controlled',
		ariaLabel: 'Controlled hover',
		kind: 'line',
		data: [
			{ label: 'A', value: 0 },
			{ label: 'B', value: 100 },
			{ label: 'C', value: 50 },
		],
		width: 200,
		height: 40,
		padding: 4,
		hoverIndex: 1,
	})
	// x = 4 + (200 - 8) / 2 = 100; y = 4 + (40 - 8) - 1 * 32 = 4.
	expect(html).toContain('data-sparkline-index="1"')
	expect(html).toContain('transform="translate(100 0)"')
	expect(html).toContain('cy="4"')
	expect(html).not.toContain('gc-sparkline-hidden')
})
