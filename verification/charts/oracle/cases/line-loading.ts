import type { OracleCase } from '../types'

export const cases: OracleCase[] = [
	{
		id: 'line-loading-pulse',
		story: 'oracle-linechartloading--pulse',
		probes: {
			revenue: '.ts-chart__line[data-ts-key^="line:revenue"]',
			costs: '.ts-chart__line[data-ts-key^="line:costs"]',
		},
		steps: [
			// The host's `ready` attribute lands 1.1s after mount (the reveal gate): wait it out so no shot races it.
			{ leave: true, tail: 1800 },
			{ settle: true },
			{ shot: 'loading-a' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-b' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-c' },
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'ready' },
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'loading-again' },
		],
	},
	{
		id: 'line-loading-sweep',
		story: 'oracle-linechartloading--sweep',
		probes: {
			revenue: '.ts-chart__line[data-ts-key^="line:revenue"]',
			costs: '.ts-chart__line[data-ts-key^="line:costs"]',
		},
		steps: [
			// The host's `ready` attribute lands 1.1s after mount (the reveal gate): wait it out so no shot races it.
			{ leave: true, tail: 1800 },
			{ settle: true },
			{ shot: 'loading-a' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-b' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-c' },
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'ready' },
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'loading-again' },
		],
	},
	{
		id: 'line-loading-component-pulse',
		story: 'oracle-linechartloading--component-pulse',
		probes: {},
		steps: [
			// The host's `ready` attribute lands 1.1s after mount (the reveal gate): wait it out so no shot races it.
			{ leave: true, tail: 1800 },
			{ settle: true },
			{ shot: 'loading-a' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-b' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-c' },
		],
	},
	{
		id: 'line-loading-component-sweep',
		story: 'oracle-linechartloading--component-sweep',
		probes: {},
		steps: [
			// The host's `ready` attribute lands 1.1s after mount (the reveal gate): wait it out so no shot races it.
			{ leave: true, tail: 1800 },
			{ settle: true },
			{ shot: 'loading-a' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-b' },
			{ click: '#oracle-freeze' },
			{ settle: true },
			{ shot: 'loading-c' },
		],
	},
]
