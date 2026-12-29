import type { OracleCase } from '../types'

import { cartesianProbes } from './area'

const HOVER = Object.keys(cartesianProbes)

export const cases: OracleCase[] = [
	{
		id: 'candlestick-default',
		story: 'oracle-candlestickchart--default',
		probes: {
			...cartesianProbes,
			body: 'g[data-ts-key="body"] > rect',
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
				probes: ['body'],
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: [0.3, 0.5] },
			{ settle: true },
			{ shot: 'updated-hover' },
		],
	},
	{
		id: 'candlestick-styled',
		story: 'oracle-candlestickchart--styled',
		probes: {
			...cartesianProbes,
			body: 'g[data-ts-key="body"] > rect',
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
			{ click: '#oracle-legend-0' },
			{ settle: true },
			{ shot: 'legend-0' },
			{ click: '#oracle-legend-1' },
			{ settle: true },
			{ shot: 'legend-1' },
			{ click: '#oracle-legend-none' },
			{ settle: true },
			{ shot: 'legend-rest' },
		],
	},
]
