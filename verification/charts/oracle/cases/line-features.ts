import type { OracleCase } from '../types'

import { cartesianProbes } from './area'

const HOVER = Object.keys(cartesianProbes)

/** A static feature chart: entrance, a hover, a slow scrub, a fast sweep and the leave, as the default cases do. */
const interactive = (
	id: string,
	story: string,
	probes: OracleCase['probes'] = {},
	at: readonly [number, number] = [0.62, 0.5],
): OracleCase => ({
	id,
	story,
	probes: {
		...cartesianProbes,
		users: '.ts-chart__line[data-ts-key^="line:users"]',
		...probes,
	},
	steps: [
		{ settle: true },
		{ shot: 'entrance' },
		{ hover: at },
		{ settle: true },
		{ shot: 'hover' },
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
	],
})

const SEGMENT = {
	...cartesianProbes,
	users: '.ts-chart__line[data-ts-key^="line:users"]',
	band: 'g[data-ts-key="segment-band"]',
	edge: 'g[data-ts-key^="segment-edge-"]',
}

const LEGEND_SERIES = {
	users: '.ts-chart__line[data-ts-key^="line:users"]',
	pageviews: '.ts-chart__line[data-ts-key^="line:pageviews"]',
}

export const cases: OracleCase[] = [
	{
		id: 'line-legend',
		story: 'oracle-linechartfeatures--legend',
		probes: { ...cartesianProbes, ...LEGEND_SERIES },
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			// A legend row's hover dims every other series (host attribute + CSS), and its release restores them.
			{
				click: '#oracle-legend-0',
				trace: 'dim-users',
				tail: 60,
				probes: ['users', 'pageviews'],
			},
			{ settle: true },
			{ shot: 'users' },
			{
				click: '#oracle-legend-1',
				trace: 'dim-pageviews',
				tail: 60,
				probes: ['users', 'pageviews'],
			},
			{ settle: true },
			{ shot: 'pageviews' },
			{
				click: '#oracle-legend-none',
				trace: 'undim',
				tail: 60,
				probes: ['users', 'pageviews'],
			},
			{ settle: true },
			{ shot: 'none' },
			{ hover: [0.4, 0.5] },
			{ settle: true },
			{ shot: 'hover' },
			{ leave: true, trace: 'leave', tail: 600 },
		],
	},
	{
		id: 'line-segment',
		story: 'oracle-linechartfeatures--segment',
		probes: SEGMENT,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			// A press-drag across the plot selects a range: a band between two rules, the series highlighted inside it.
			{
				click: '#oracle-drag',
				trace: 'drag',
				tail: 100,
				probes: ['band', 'edge', 'dot', 'crosshair', 'pill'],
			},
			{ settle: true },
			{ shot: 'selected' },
			{ hover: [0.62, 0.5] },
			{ settle: true },
			{ shot: 'hover' },
			{ leave: true, trace: 'leave', tail: 600 },
		],
	},
	interactive('line-markers', 'oracle-linechartfeatures--markers'),
	interactive(
		'line-series-markers',
		'oracle-linechartfeatures--series-markers',
	),
	interactive(
		'line-reference-area',
		'oracle-linechartfeatures--reference-area',
	),
	interactive(
		'line-projection',
		'oracle-linechartfeatures--projection',
		{},
		[0.5, 0.5],
	),
]
