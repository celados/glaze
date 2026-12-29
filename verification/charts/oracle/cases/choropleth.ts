import type { OracleCase } from '../types'

// Probes on the reference's classes; the oracle renames `bkm` -> `gc` on the Glaze side.
const choroplethProbes = {
	features: '.bkm-choro-features',
	highlight: '.bkm-choro-hl',
	tooltip: '.ts-chart-tooltip.bkm-choro-tooltip',
}

export const cases: OracleCase[] = [
	{
		id: 'choropleth-default',
		story: 'oracle-choroplethchart--default',
		host: '[data-bkm-chart="choropleth"]',
		probes: choroplethProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			// Hover United States ([0.23, 0.50]).
			{ hover: [0.23, 0.5] },
			{ settle: true },
			{ shot: 'hover-us' },
			// Hover Russia ([0.76, 0.30]).
			{ hover: [0.76, 0.3] },
			{ settle: true },
			{ shot: 'hover-russia' },
			// Slow scrub across Eurasia (France -> Russia -> China).
			{ hover: [0.51, 0.45] },
			{ settle: true },
			{
				path: { from: [0.51, 0.45], to: [0.79, 0.52], ms: 1200 },
				trace: 'scrub',
				tail: 600,
			},
			// Fast sweep from China to India.
			{
				path: { from: [0.79, 0.52], to: [0.72, 0.6], ms: 240 },
				trace: 'sweep',
				tail: 600,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 500 },
			{ settle: true },
			{ shot: 'rest' },
			{ focus: true, trace: 'focus', tail: 500 },
			{ key: 'ArrowRight', trace: 'keys', tail: 500 },
			{ key: 'ArrowRight', tail: 300 },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		id: 'choropleth-shaded',
		story: 'oracle-choroplethchart--shaded',
		host: '[data-bkm-chart="choropleth"]',
		probes: choroplethProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.23, 0.5] },
			{ settle: true },
			{ shot: 'hover-us' },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 700,
				staticReason:
					'The data update changes country fills and tooltip text without moving the marks.',
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: [0.36, 0.79] },
			{ settle: true },
			{ shot: 'updated-hover-brazil' },
			{ leave: true, trace: 'leave', tail: 500 },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
