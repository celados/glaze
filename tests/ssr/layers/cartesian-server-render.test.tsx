import { renderToString } from '@solidjs/web'
import { OBSERVE } from 'solid-js'
import { expect, test } from 'vitest'

import { AreaChart } from '../../../src/components/area-chart'
import { LineChart } from '../../../src/components/line-chart'

const rows = [
	{ date: '2026-11-01', revenue: 12000 },
	{ date: '2026-11-02', revenue: 13500 },
	{ date: '2026-11-03', revenue: 11000 },
	{ date: '2026-11-04', revenue: 14500 },
]

// Solid's dev build reports a setter called during a server render as SERVER_WRITE, once per
// module instance: the findings are collected for the whole file, and every render below counts.
const serverWrites: string[] = []
if (!OBSERVE) throw new Error("the SSR gate runs Solid's dev build")
OBSERVE.diagnostics.subscribe((finding) => {
	if (finding.code === 'SERVER_WRITE') serverWrites.push(finding.message ?? '')
})

test('an AreaChart background renders its pattern on the server, scoped to the chart', () => {
	const html = renderToString(() => (
		<AreaChart
			data={rows}
			background={{ pattern: 'dots', color: 'var(--chart-grid)' }}
			areas={[{ dataKey: 'revenue' }]}
		/>
	))
	const id = /<pattern[^>]* id="([^"]+-chart-background)"/.exec(html)?.[1]
	expect(id).toBeDefined()
	expect(html).toContain(`url(#${id})`)
})

test('a ReferenceArea pattern renders on the server, scoped to the chart', () => {
	const html = renderToString(() => (
		<AreaChart
			data={rows}
			areas={[{ dataKey: 'revenue' }]}
			referenceAreas={[{ y1: 11500, y2: 13000, pattern: 'diagonal' }]}
		/>
	))
	expect(html).toMatch(/<pattern[^>]* id="[^"]+-refarea-pattern-0"/)
})

test('the cartesian chart server render writes no signal', () => {
	renderToString(() => (
		<>
			<LineChart data={rows} lines={[{ dataKey: 'revenue' }]} />
			<AreaChart
				data={rows}
				areas={[{ dataKey: 'revenue' }]}
				status="loading"
			/>
		</>
	))
	expect(serverWrites).toEqual([])
})
