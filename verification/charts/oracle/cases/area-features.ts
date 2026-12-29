import type { OracleCase } from '../types'

import { cartesianProbes } from './area'

const HOVER = Object.keys(cartesianProbes)

const interactive = (id: string, story: string): OracleCase => ({
	id,
	story,
	probes: {
		...cartesianProbes,
		revenue: '.ts-chart__line[data-ts-key^="area:revenue:string"]',
	},
	steps: [
		{ settle: true },
		{ shot: 'entrance' },
		{ hover: [0.62, 0.5] },
		{ settle: true },
		{ shot: 'hover' },
		{
			path: { from: [0.12, 0.5], to: [0.88, 0.5], ms: 1500 },
			trace: 'scrub',
			tail: 600,
			probes: HOVER,
		},
		{ settle: true },
		{ shot: 'after-sweep' },
		{ leave: true, trace: 'leave', tail: 600 },
		{ settle: true },
		{ shot: 'rest' },
	],
})

export const cases: OracleCase[] = [
	interactive('area-pattern', 'oracle-areachartfeatures--pattern'),
	interactive('area-background', 'oracle-areachartfeatures--background'),
]
