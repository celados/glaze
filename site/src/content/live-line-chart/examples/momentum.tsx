import { LiveLineChart } from '@celados/glaze/live-line-chart'
import { Switch } from '@celados/glaze/switch'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

import '@celados/glaze/chart.css'

type Point = { time: number; value: number }

const usd = (value: number) => `$${value.toFixed(2)}`

export default function LiveLineChartMomentum() {
	const [data, setData] = createSignal<Point[]>([])
	const [value, setValue] = createSignal(98)
	const [paused, setPaused] = createSignal(false)
	onSettled(() => {
		let price = 98
		let drift = 0
		const step = () => {
			drift = drift * 0.9 + (Math.random() - 0.5) * 0.006
			return (price = Math.max(1, price * (1 + drift)))
		}
		const now = Date.now() / 1000
		setData(
			Array.from({ length: 40 }, (_, i) => ({
				time: now - (40 - i) * 0.6,
				value: step(),
			})),
		)
		const id = setInterval(() => {
			const next = { time: Date.now() / 1000, value: step() }
			setData((prev) => [...prev.filter((p) => p.time > next.time - 60), next])
			setValue(next.value)
		}, 600)
		return () => clearInterval(id)
	})
	return (
		<div {...stylex.attrs(s.stack)}>
			<Switch label="Pause" checked={paused()} onCheckedChange={setPaused} />
			<LiveLineChart
				data={data()}
				value={value()}
				paused={paused()}
				exaggerate
				line={{
					formatValue: usd,
					pulse: false,
					momentumColors: { up: '#10b981', down: '#ef4444', flat: '#a1a1aa' },
				}}
				xAxis
				yAxis={{ formatValue: usd }}
				tooltip={{ showDatePill: false }}
				margin={{ top: 16, right: 16, bottom: 40, left: 64 }}
				style={{ height: 260 }}
				ariaLabel="Live price"
			/>
		</div>
	)
}

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
})
