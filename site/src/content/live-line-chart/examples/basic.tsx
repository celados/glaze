import { LiveLineChart } from '@celados/glaze/live-line-chart'
import { createSignal, onSettled } from 'solid-js'

import '@celados/glaze/chart.css'

type Point = { time: number; value: number }

const usd = (value: number) => `$${value.toFixed(2)}`

export default function LiveLineChartBasic() {
	// Samples start in the browser: time is the reader's clock, not the server's.
	const [data, setData] = createSignal<Point[]>([])
	const [value, setValue] = createSignal(142.5)
	onSettled(() => {
		const now = Date.now() / 1000
		let price = 142.5
		const step = () =>
			(price = Math.max(1, price * (1 + (Math.random() - 0.48) * 0.01)))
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
		<LiveLineChart
			data={data()}
			value={value()}
			window={30}
			line={{ formatValue: usd }}
			xAxis
			yAxis={{ formatValue: usd, position: 'right' }}
			tooltip={{ showDatePill: false }}
			margin={{ top: 16, right: 64, bottom: 40, left: 16 }}
			style={{ height: 260 }}
			ariaLabel="Live price"
		/>
	)
}
