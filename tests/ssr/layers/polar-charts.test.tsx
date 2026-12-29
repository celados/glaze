import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { expect, test } from 'vitest'

import { GaugeChart } from '../../../src/components/gauge-chart'
import { PieChart } from '../../../src/components/pie-chart'
import { RadarChart } from '../../../src/components/radar-chart'
import { RingChart } from '../../../src/components/ring-chart'

// The polar charts' server-render cases (bun run test:ssr). Every module's plain server render
// is tests/ssr/solid.test.tsx; these render each chart with its data: the pie, ring and radar
// draw on the client after mount, so the server markup is the correctly sized shell (and the
// centre stat, whose number the NumberFlow element renders itself); the gauge draws its SVG.

const render = (component: (props: never) => unknown, props: object) =>
	renderToString(() => createComponent(component as never, props as never))

const slices = [
	{ label: 'Electronics', value: 4250 },
	{ label: 'Clothing', value: 3120 },
]

test('a pie renders its shell and a donut its centre', () => {
	const pie = render(PieChart, { data: slices, size: 280 })
	expect(pie).toContain('data-gc-chart="pie"')
	const donut = render(PieChart, {
		data: slices,
		size: 280,
		innerRadius: 80,
		center: { defaultLabel: 'Total sales' },
	})
	expect(donut).toContain('Total sales')
	expect(donut).toContain('number-flow-solid')
})

test('rings render their shell and centre', () => {
	const html = render(RingChart, {
		data: [{ label: 'Organic', value: 4250, maxValue: 5000 }],
		size: 320,
		center: { defaultLabel: 'Total Sessions' },
	})
	expect(html).toContain('data-gc-chart="ring"')
	expect(html).toContain('Total Sessions')
})

test('a radar renders without a client to mount on', () => {
	const html = render(RadarChart, {
		data: [{ label: 'A', values: { x: 10, y: 20 } }],
		metrics: [
			{ key: 'x', label: 'X' },
			{ key: 'y', label: 'Y' },
		],
		size: 400,
		grid: true,
		areas: [{ index: 0 }],
	})
	expect(html).toContain('data-gc-radar')
})

test('a gauge server-renders its notches, its gradient and its label', () => {
	const arc = render(GaugeChart, { value: 66, centerValue: 428_000 })
	expect(arc).toContain('gauge:bg')
	expect(arc).toContain('number-flow-solid')
	const linear = render(GaugeChart, {
		orientation: 'linear',
		useGradient: true,
		value: 72,
		centerValue: 10,
		labelPlacement: 'bottom',
	})
	expect(linear).toContain('gauge:active')
	expect(linear).toContain('linearGradient')
})
