// Fixed funnel fixtures (from showcase/lib/docs-data.ts): never Date.now().
export interface FunnelFixtureStage {
	readonly label: string
	readonly value: number
	readonly displayValue?: string
	readonly color?: string
}

export function funnelData(): FunnelFixtureStage[] {
	return [
		{ label: 'Visitors', value: 12400, displayValue: '12.4k' },
		{ label: 'Leads', value: 6800, displayValue: '6.8k' },
		{ label: 'Qualified', value: 3200, displayValue: '3.2k' },
		{ label: 'Proposals', value: 1500, displayValue: '1.5k' },
		{ label: 'Closed', value: 620, displayValue: '620' },
	]
}

export function funnelDataUpdated(): FunnelFixtureStage[] {
	return [
		{ label: 'Visitors', value: 15000, displayValue: '15.0k' },
		{ label: 'Leads', value: 9400, displayValue: '9.4k' },
		{ label: 'Qualified', value: 5100, displayValue: '5.1k' },
		{ label: 'Proposals', value: 2600, displayValue: '2.6k' },
		{ label: 'Closed', value: 1180, displayValue: '1.2k' },
	]
}
