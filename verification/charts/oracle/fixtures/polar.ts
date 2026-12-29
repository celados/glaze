// The polar charts' data: the values of the reference's docs demos (showcase lib/docs-data.ts pieDocsData,
// ringDocsData, radarDocsData, gaugeDocsProps), plus an updated set for each data-update step.
export interface PieItem {
	label: string
	value: number
	color: string
}

export const pieData = (): PieItem[] => [
	{ label: 'Electronics', value: 4250, color: '#0ea5e9' },
	{ label: 'Clothing', value: 3120, color: '#a855f7' },
	{ label: 'Food', value: 2100, color: '#f59e0b' },
	{ label: 'Home', value: 1580, color: '#10b981' },
	{ label: 'Other', value: 1050, color: '#ef4444' },
]

/** The same slices with other shares, for a data-update step. */
export const pieDataUpdated = (): PieItem[] =>
	pieData().map((item, i) => ({
		...item,
		value: [2400, 4800, 1500, 2600, 900][i] ?? item.value,
	}))

export interface RingItem {
	label: string
	value: number
	maxValue: number
	color: string
}

export const ringData = (): RingItem[] => [
	{ label: 'Organic', value: 4250, maxValue: 5000, color: '#0ea5e9' },
	{ label: 'Paid', value: 3120, maxValue: 5000, color: '#a855f7' },
	{ label: 'Email', value: 2100, maxValue: 5000, color: '#f59e0b' },
	{ label: 'Social', value: 1580, maxValue: 5000, color: '#10b981' },
	{ label: 'Referral', value: 1050, maxValue: 5000, color: '#ef4444' },
	{ label: 'Direct', value: 747, maxValue: 5000, color: '#6366f1' },
]

export const ringDataUpdated = (): RingItem[] =>
	ringData().map((item, i) => ({
		...item,
		value: [2600, 4400, 3900, 700, 2300, 1900][i] ?? item.value,
	}))

export const radarMetrics = () => [
	{ key: 'engagement', label: 'Engagement' },
	{ key: 'pagesPerSession', label: 'Pages/Session' },
	{ key: 'sessionDuration', label: 'Session Duration' },
	{ key: 'conversionRate', label: 'Conversion' },
	{ key: 'bounceInverse', label: 'Retention' },
]

export interface RadarItem {
	label: string
	color: string
	values: Record<string, number>
}

export const radarData = (): RadarItem[] => [
	{
		label: 'Google Search',
		color: '#3b82f6',
		values: {
			engagement: 72,
			pagesPerSession: 68,
			sessionDuration: 70,
			conversionRate: 75,
			bounceInverse: 65,
		},
	},
	{
		label: 'Display Ads',
		color: '#f59e0b',
		values: {
			engagement: 85,
			pagesPerSession: 45,
			sessionDuration: 40,
			conversionRate: 30,
			bounceInverse: 88,
		},
	},
	{
		label: 'Newsletter',
		color: '#10b981',
		values: {
			engagement: 45,
			pagesPerSession: 90,
			sessionDuration: 92,
			conversionRate: 88,
			bounceInverse: 42,
		},
	},
	{
		label: 'Social',
		color: '#ec4899',
		values: {
			engagement: 95,
			pagesPerSession: 35,
			sessionDuration: 25,
			conversionRate: 55,
			bounceInverse: 78,
		},
	},
]

export const radarDataUpdated = (): RadarItem[] =>
	radarData().map((item, i) => ({
		...item,
		values: Object.fromEntries(
			Object.entries(item.values).map(([key, value], j) => [
				key,
				Math.max(10, Math.min(100, value + ((i + j) % 2 === 0 ? 14 : -18))),
			]),
		),
	}))

export const gaugeDocs = {
	value: 66,
	centerValue: 428_000,
	defaultLabel: 'ARR run rate',
	spacing: 25,
	inactiveFillOpacity: 0.4,
	formatOptions: {
		style: 'currency' as const,
		currency: 'USD',
		maximumFractionDigits: 0,
	},
}
