import { SankeyChart, type SankeyData } from '@celados/glaze/sankey-chart'

import '@celados/glaze/chart.css'

export default function SankeyChartBasic() {
	return <SankeyChart data={data} link node tooltip ariaLabel="Traffic flow" />
}

const data: SankeyData = {
	nodes: [
		{ name: 'Organic search', category: 'source' },
		{ name: 'Paid search', category: 'source' },
		{ name: 'Email', category: 'source' },
		{ name: 'Blog', category: 'landing' },
		{ name: 'Pricing', category: 'landing' },
		{ name: 'Converted', category: 'outcome' },
		{ name: 'Bounced', category: 'outcome' },
	],
	links: [
		{ source: 0, target: 3, value: 4200 },
		{ source: 0, target: 4, value: 1500 },
		{ source: 1, target: 4, value: 3100 },
		{ source: 1, target: 3, value: 800 },
		{ source: 2, target: 4, value: 2100 },
		{ source: 2, target: 3, value: 900 },
		{ source: 3, target: 5, value: 2100 },
		{ source: 3, target: 6, value: 3800 },
		{ source: 4, target: 5, value: 4500 },
		{ source: 4, target: 6, value: 2200 },
	],
}
