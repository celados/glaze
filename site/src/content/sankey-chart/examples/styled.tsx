import { SankeyChart, type SankeyData } from '@celados/glaze/sankey-chart'

import '@celados/glaze/chart.css'

export default function SankeyChartStyled() {
	return (
		<SankeyChart
			data={data}
			aspectRatio="4 / 3"
			nodeWidth={16}
			nodePadding={24}
			link
			node={{ labelOrientation: 'vertical', lineCap: 4 }}
			tooltip
			ariaLabel="Traffic flow"
		/>
	)
}

const data: SankeyData = {
	nodes: [
		{ name: 'Organic search', category: 'source' },
		{ name: 'Paid search', category: 'source' },
		{ name: 'Email', category: 'source' },
		{ name: 'Direct', category: 'source' },
		{ name: 'Blog', category: 'landing' },
		{ name: 'Pricing', category: 'landing' },
		{ name: 'Docs', category: 'landing' },
		{ name: 'Converted', category: 'outcome' },
		{ name: 'Engaged', category: 'outcome' },
		{ name: 'Bounced', category: 'outcome' },
	],
	links: [
		{ source: 0, target: 4, value: 4200 },
		{ source: 0, target: 6, value: 2800 },
		{ source: 1, target: 5, value: 3100 },
		{ source: 2, target: 5, value: 2100 },
		{ source: 2, target: 4, value: 900 },
		{ source: 3, target: 5, value: 1800 },
		{ source: 3, target: 6, value: 1100 },
		{ source: 4, target: 8, value: 3200 },
		{ source: 4, target: 9, value: 1900 },
		{ source: 5, target: 7, value: 4500 },
		{ source: 5, target: 9, value: 2500 },
		{ source: 6, target: 8, value: 2400 },
		{ source: 6, target: 7, value: 1500 },
	],
}
