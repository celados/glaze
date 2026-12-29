import type { OracleCase } from '../types'

// Probes of the funnel hover parts: each stage's ring group (dims), label group (spring opacity dim) and innermost ring (spring pop).
export const funnelProbes = {
	...Object.fromEntries(
		Array.from({ length: 5 }, (_, i) => [
			`fr${i}`,
			`.bkm-fs:nth-child(${i + 1}) > .bkm-fr`,
		]),
	),
	...Object.fromEntries(
		Array.from({ length: 5 }, (_, i) => [
			`fl${i}`,
			`.bkm-fs:nth-child(${i + 1}) > .bkm-fl`,
		]),
	),
	...Object.fromEntries(
		Array.from({ length: 5 }, (_, i) => [
			`r${i}`,
			`.bkm-fs:nth-child(${i + 1}) .bkm-l2`,
		]),
	),
}
const PARTS = Object.keys(funnelProbes)

export const cases: OracleCase[] = [
	{
		id: 'funnel-default',
		story: 'oracle-funnelchart--default',
		host: '[data-bkm-chart="funnel"]',
		probes: funnelProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.3, 0.5] },
			{ settle: true },
			{ shot: 'hover-leads' },
			{
				path: { from: [0.3, 0.5], to: [0.9, 0.5], ms: 1500 },
				trace: 'scrub',
				tail: 600,
				probes: PARTS,
			},
			{
				path: { from: [0.9, 0.5], to: [0.1, 0.5], ms: 400 },
				trace: 'sweep',
				tail: 700,
				probes: PARTS,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600, probes: PARTS },
			{ settle: true },
			{ shot: 'rest' },
			{ click: '#oracle-update', tail: 60 },
			{ settle: true },
			{ shot: 'updated' },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'updated-hover' },
			{ leave: true, tail: 400 },
			{ focus: true, trace: 'focus', tail: 500, probes: PARTS },
			{ key: 'ArrowRight', trace: 'keys', tail: 500, probes: PARTS },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		id: 'funnel-vertical',
		story: 'oracle-funnelchart--vertical',
		host: '[data-bkm-chart="funnel"]',
		probes: funnelProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.5, 0.3] },
			{ settle: true },
			{ shot: 'hover-leads' },
			{
				path: { from: [0.5, 0.3], to: [0.5, 0.9], ms: 900 },
				trace: 'scrub',
				tail: 600,
				probes: PARTS,
			},
			{ settle: true },
			{ shot: 'after-scrub' },
			{ leave: true, trace: 'leave', tail: 600, probes: PARTS },
			{ settle: true },
			{ shot: 'rest' },
			{ focus: true, trace: 'focus', tail: 500, probes: PARTS },
			{ key: 'ArrowDown', trace: 'keys', tail: 500, probes: PARTS },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
]
