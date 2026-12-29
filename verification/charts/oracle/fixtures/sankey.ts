// Fixed Sankey datasets from showcase/lib/docs-data.ts (sankeyDocsData) and an updated flow distribution for oracle data-update cases.
import type { SankeyData } from '../../../../src/charts/sankey/types'

export function sankeyData(): SankeyData {
	return {
		nodes: [
			{ name: 'Organic Search', category: 'source' },
			{ name: 'Paid Search', category: 'source' },
			{ name: 'Paid Social', category: 'source' },
			{ name: 'Email', category: 'source' },
			{ name: 'Referral', category: 'source' },
			{ name: 'Direct', category: 'source' },
			{ name: 'Blog', category: 'landing' },
			{ name: 'Pricing', category: 'landing' },
			{ name: 'Product', category: 'landing' },
			{ name: 'Docs', category: 'landing' },
			{ name: 'Homepage', category: 'landing' },
			{ name: 'Converted', category: 'outcome' },
			{ name: 'Engaged', category: 'outcome' },
			{ name: 'Bounced', category: 'outcome' },
		],
		links: [
			{ source: 0, target: 6, value: 4200 },
			{ source: 0, target: 9, value: 2800 },
			{ source: 0, target: 7, value: 1500 },
			{ source: 1, target: 7, value: 3100 },
			{ source: 1, target: 8, value: 2200 },
			{ source: 1, target: 6, value: 800 },
			{ source: 2, target: 6, value: 2800 },
			{ source: 2, target: 10, value: 1900 },
			{ source: 2, target: 8, value: 600 },
			{ source: 3, target: 7, value: 2100 },
			{ source: 3, target: 8, value: 1400 },
			{ source: 3, target: 6, value: 900 },
			{ source: 4, target: 6, value: 1800 },
			{ source: 4, target: 9, value: 1200 },
			{ source: 4, target: 7, value: 700 },
			{ source: 5, target: 10, value: 3500 },
			{ source: 5, target: 7, value: 1800 },
			{ source: 5, target: 8, value: 1100 },
			{ source: 6, target: 11, value: 2100 },
			{ source: 6, target: 12, value: 4800 },
			{ source: 6, target: 13, value: 3600 },
			{ source: 7, target: 11, value: 4500 },
			{ source: 7, target: 12, value: 3200 },
			{ source: 7, target: 13, value: 1500 },
			{ source: 8, target: 11, value: 2800 },
			{ source: 8, target: 12, value: 1900 },
			{ source: 8, target: 13, value: 600 },
			{ source: 9, target: 11, value: 800 },
			{ source: 9, target: 12, value: 2400 },
			{ source: 9, target: 13, value: 800 },
			{ source: 10, target: 11, value: 1200 },
			{ source: 10, target: 12, value: 1800 },
			{ source: 10, target: 13, value: 2400 },
		],
	}
}

export function sankeyDataUpdated(): SankeyData {
	const base = sankeyData()
	return {
		nodes: base.nodes,
		links: base.links.map((link, i) => ({
			...link,
			value: Math.round(link.value * (i % 2 === 0 ? 0.72 : 1.38)),
		})),
	}
}

export function sankeyCompactData(): SankeyData {
	return {
		nodes: [
			{ name: 'Organic Search', category: 'source' },
			{ name: 'Paid Search', category: 'source' },
			{ name: 'Blog', category: 'landing' },
			{ name: 'Pricing', category: 'landing' },
			{ name: 'Converted', category: 'outcome' },
			{ name: 'Bounced', category: 'outcome' },
		],
		links: [
			{ source: 0, target: 2, value: 4200 },
			{ source: 0, target: 3, value: 1500 },
			{ source: 1, target: 3, value: 3100 },
			{ source: 2, target: 4, value: 2100 },
			{ source: 2, target: 5, value: 3600 },
			{ source: 3, target: 4, value: 4500 },
			{ source: 3, target: 5, value: 1500 },
		],
	}
}
