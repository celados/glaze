import type { OracleCase } from '../types'

/** Probes of the cartesian hover parts, by the reference's class names (Glaze's are derived, see scripts/chart-oracle/probes.mjs). */
export const cartesianProbes = {
	crosshair: '.bkm-hov-x',
	dot: '.bkm-hov-dot',
	pill: '.bkm-hov-pill-box',
	tooltip: '.ts-chart-tooltip',
}

const HOVER = Object.keys(cartesianProbes)

export const cases: OracleCase[] = [
	{
		id: 'area-default',
		story: 'oracle-areachart--default',
		probes: {
			...cartesianProbes,
			revenue: '.ts-chart__line[data-ts-key^="area:revenue:string"]',
			costs: '.ts-chart__line[data-ts-key^="area:costs:string"]',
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
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 900,
				probes: ['revenue', 'costs'],
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: [0.3, 0.5] },
			{ settle: true },
			{ shot: 'updated-hover' },
		],
	},
]
