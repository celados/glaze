import { CandlestickChart } from '@celados/glaze/candlestick-chart'

import '@celados/glaze/chart.css'

export default function CandlestickChartBasic() {
	return (
		<CandlestickChart
			data={data}
			candlestick={{ fadedOpacity: 0.25 }}
			xAxis
			tooltip
			ariaLabel="Daily price"
		/>
	)
}

const data = [
	[100, 108, 96, 104],
	[104, 112, 101, 109],
	[109, 115, 105, 108],
	[108, 114, 102, 110],
	[110, 118, 108, 115],
	[115, 120, 111, 113],
	[113, 119, 110, 117],
	[117, 124, 115, 121],
	[121, 126, 118, 120],
	[120, 128, 117, 125],
].map(([open, high, low, close], i) => ({
	date: new Date(Date.UTC(2026, 0, i + 1)),
	open,
	high,
	low,
	close,
}))
