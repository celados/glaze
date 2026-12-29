import type { OracleCase } from '../types'

import { cartesianProbes } from './area'

const COMPOSED_NO_CROSSHAIR = {
	dot: '.bkm-hov-dot',
	pill: '.bkm-hov-pill-box',
	tooltip: '.ts-chart-tooltip',
}
const HOVER_NO_X = Object.keys(COMPOSED_NO_CROSSHAIR)
const HOVER_ALL = Object.keys(cartesianProbes)

export const cases: OracleCase[] = [
	{
		id: 'composed-default',
		story: 'oracle-composedchart--default',
		probes: {
			...COMPOSED_NO_CROSSHAIR,
			revenue: '.ts-chart__line[data-ts-key^="line:revenue:string"]',
			bar0: 'rect[data-ts-key^="bar:units:string:"][data-ts-key$=":0"]',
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
				probes: HOVER_NO_X,
			},
			{
				path: { from: [0.88, 0.5], to: [0.12, 0.5], ms: 220 },
				trace: 'sweep',
				tail: 700,
				probes: HOVER_NO_X,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			{ focus: true },
			{ key: 'ArrowRight', trace: 'key-right', tail: 500, probes: HOVER_NO_X },
			{ settle: true },
			{ shot: 'keyboard' },
			{ leave: true },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 900,
				probes: ['revenue', 'bar0'],
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: [0.3, 0.5] },
			{ settle: true },
			{ shot: 'updated-hover' },
		],
	},
	{
		id: 'composed-stacked',
		story: 'oracle-composedchart--stacked',
		probes: {
			...cartesianProbes,
			revenue: '.ts-chart__line[data-ts-key^="line:revenue:string"]',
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
				probes: HOVER_ALL,
			},
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			{ click: '#oracle-legend-0' },
			{ settle: true },
			{ shot: 'legend-0' },
			{ click: '#oracle-legend-2' },
			{ settle: true },
			{ shot: 'legend-2' },
			{ click: '#oracle-legend-none' },
			{ settle: true },
			{ shot: 'legend-rest' },
		],
	},
]
