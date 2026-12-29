import type { OracleCase } from '../types'

import { cartesianProbes } from './area'

const HOVER = Object.keys(cartesianProbes)

export const cases: OracleCase[] = [
	{
		id: 'line-default',
		story: 'oracle-linechart--default',
		probes: {
			...cartesianProbes,
			revenue: '.ts-chart__line[data-ts-key^="line:revenue"]',
			costs: '.ts-chart__line[data-ts-key^="line:costs"]',
		},
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.62, 0.5] },
			{ settle: true },
			{ shot: 'hover' },
			{
				path: { from: [0.1, 0.4], to: [0.9, 0.6], ms: 1200 },
				trace: 'scrub',
				tail: 600,
				probes: HOVER,
			},
			{
				path: { from: [0.9, 0.6], to: [0.2, 0.4], ms: 180 },
				trace: 'sweep',
				tail: 700,
				probes: HOVER,
			},
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 900,
				probes: ['revenue', 'costs'],
			},
			{ settle: true },
			{ shot: 'updated' },
			{ focus: true, trace: 'focus', tail: 500, probes: HOVER },
			{ key: 'ArrowRight', trace: 'keys', tail: 400, probes: HOVER },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
]
