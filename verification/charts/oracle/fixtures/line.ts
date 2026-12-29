// The line docs demo's data (showcase lib/docs-data.ts lineChartDocsData: users / pageviews over 30 days) on fixed dates, with the
// docs markers (lineChartDocsMarkers) at their day offsets from the last row, so both sides of the oracle draw the same ticks.
const DAY = 24 * 60 * 60 * 1000
const START = Date.UTC(2026, 10, 1, 12)

const VALUES: readonly (readonly [number, number])[] = [
	[1200, 4500],
	[1350, 4800],
	[1100, 4200],
	[1450, 5100],
	[1380, 4900],
	[1520, 5400],
	[1600, 5800],
	[1480, 5200],
	[1550, 5500],
	[1420, 5000],
	[1680, 6100],
	[1750, 6400],
	[1620, 5900],
	[1580, 5700],
	[1720, 6200],
	[1850, 6800],
	[1780, 6500],
	[1650, 6000],
	[1920, 7100],
	[1880, 6900],
	[1750, 6400],
	[1980, 7300],
	[2050, 7600],
	[1920, 7100],
	[2100, 7800],
	[2180, 8100],
	[2050, 7600],
	[2250, 8400],
	[2320, 8700],
	[2400, 9000],
]

export type LineRow = {
	date: Date
	users: number
	pageviews: number
}

export const lineRows = (): LineRow[] =>
	VALUES.map(([users, pageviews], i) => ({
		date: new Date(START + i * DAY),
		users,
		pageviews,
	}))

const at = (daysBack: number): Date => new Date(START + (29 - daysBack) * DAY)

export interface DocsMarker {
	date: Date
	icon: string
	title: string
	description: string
	href: string
	target: '_blank' | '_self'
}

/** lineChartDocsMarkers: a cluster of four on day 24, singles on days 17 and a pair on day 9. */
export const docsMarkers = (): DocsMarker[] => [
	{
		date: at(5),
		icon: '\u{1F680}',
		title: 'v1.2.0 Released',
		description: 'New chart animations',
		href: 'https://github.com/bklit/bklit-ui/releases',
		target: '_blank',
	},
	{
		date: at(5),
		icon: '\u{1F41B}',
		title: 'Bug Fix',
		description: 'Fixed tooltip positioning',
		href: 'https://github.com/bklit/bklit-ui/issues',
		target: '_blank',
	},
	{
		date: at(5),
		icon: '\u{1F4E6}',
		title: 'Dependency Update',
		description: 'Updated motion to v12',
		href: 'https://motion.dev',
		target: '_blank',
	},
	{
		date: at(5),
		icon: '\u26A1',
		title: 'Performance',
		description: '50% faster renders',
		href: '#performance',
		target: '_self',
	},
	{
		date: at(12),
		icon: '\u2728',
		title: 'Feature Launch',
		description: 'Added grid support',
		href: '#grid',
		target: '_self',
	},
	{
		date: at(20),
		icon: '\u{1F3A8}',
		title: 'Design Update',
		description: 'New color system',
		href: '#theming',
		target: '_self',
	},
	{
		date: at(20),
		icon: '\u{1F4DD}',
		title: 'Docs Updated',
		description: 'Added examples',
		href: '#usage',
		target: '_self',
	},
]

/** The markers demo's set: a same-date cluster of three and two singles, at fixed row indexes. */
export const demoMarkers = (): Omit<DocsMarker, 'href' | 'target'>[] => {
	const rows = lineRows()
	const day = (i: number): Date => rows[i].date
	return [
		{
			date: day(12),
			icon: '\u{1F680}',
			title: 'Launch',
			description: 'Release shipped',
		},
		{
			date: day(12),
			icon: '\u26A0\uFE0F',
			title: 'Alert',
			description: 'Threshold breached',
		},
		{
			date: day(12),
			icon: '\u{1F527}',
			title: 'Fix',
			description: 'Hotfix deployed',
		},
		{
			date: day(6),
			icon: '\u{1F389}',
			title: 'Milestone',
			description: '100k users',
		},
		{
			date: day(21),
			icon: '\u{1F4C8}',
			title: 'Growth',
			description: 'Quarterly peak',
		},
	]
}
