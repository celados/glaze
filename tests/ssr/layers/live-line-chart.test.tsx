import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { expect, test } from 'vitest'

import { LiveLineChart } from '../../../src/components/live-line-chart'

const render = (component: (props: never) => unknown, props: object) =>
	renderToString(() => createComponent(component as never, props as never))

test('a live line chart server-renders its sized shell', () => {
	const html = render(LiveLineChart, {
		data: [
			{ time: 1_782_820_798, value: 142.1 },
			{ time: 1_782_820_799, value: 142.5 },
		],
		value: 142.5,
		style: { height: 260 },
		line: { dataKey: 'value' },
		xAxis: true,
		yAxis: true,
		tooltip: true,
	})
	expect(html).toContain('data-gc-chart="liveline"')
	expect(html).toContain('height:260px')
})
