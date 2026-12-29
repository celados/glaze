import { SunburstChart } from '@celados/glaze/sunburst-chart'

import '@celados/glaze/chart.css'

export default function SunburstChartBasic() {
	return <SunburstChart data={data} size={360} center labels hint />
}

const data = {
	name: 'Revenue',
	children: [
		{
			name: 'Product',
			children: [
				{
					name: 'Enterprise',
					children: [
						{ name: 'Americas', value: 90 },
						{ name: 'EMEA', value: 60 },
						{ name: 'APAC', value: 48 },
					],
				},
				{
					name: 'Pro',
					children: [
						{ name: 'Teams', value: 90 },
						{ name: 'Solo', value: 55 },
					],
				},
				{ name: 'Starter', value: 95 },
			],
		},
		{
			name: 'Services',
			children: [
				{ name: 'Consulting', value: 160 },
				{ name: 'Support', value: 90 },
				{ name: 'Training', value: 55 },
			],
		},
		{
			name: 'Partners',
			children: [
				{ name: 'Referrals', value: 120 },
				{ name: 'Affiliates', value: 75 },
			],
		},
	],
}
