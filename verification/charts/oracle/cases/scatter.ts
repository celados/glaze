import type { OracleCase } from '../types'

import { cartesianProbes } from './area'

const HOVER = Object.keys(cartesianProbes)

export const cases: OracleCase[] = [
	{
		id: 'scatter-default',
		story: 'oracle-scatterchart--default',
		probes: {
			...cartesianProbes,
			sessions: 'g.ts-chart__dot[data-ts-key="sessions"]',
			conversions: 'g.ts-chart__dot[data-ts-key="conversions"]',
		},
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'hover-mid' },
			{
				path: { from: [0.12, 0.5], to: [0.88, 0.5], ms: 1500 },
				trace: 'scrub',
				tail: 600,
				probes: HOVER,
			},
			{
				path: { from: [0.88, 0.5], to: [0.12, 0.5], ms: 220 },
				trace: 'sweep',
				tail: 700,
				probes: HOVER,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			{ focus: true },
			{ key: 'ArrowRight', trace: 'key-right', tail: 500, probes: HOVER },
			{ settle: true },
			{ shot: 'keyboard' },
			{ leave: true },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 700,
				probes: ['sessions', 'conversions'],
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: [0.3, 0.5] },
			{ settle: true },
			{ shot: 'updated-hover' },
		],
	},
	{
		id: 'scatter-styled',
		story: 'oracle-scatterchart--styled',
		probes: {
			...cartesianProbes,
			sessions: 'g.ts-chart__dot[data-ts-key="sessions"]',
		},
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'hover-mid' },
			{
				path: { from: [0.12, 0.5], to: [0.88, 0.5], ms: 1200 },
				trace: 'scrub',
				tail: 600,
				probes: HOVER,
			},
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
