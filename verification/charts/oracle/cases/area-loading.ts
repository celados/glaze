import type { OracleCase } from '../types'

export const cases: OracleCase[] = [
	{
		id: 'area-loading-pulse',
		story: 'oracle-areachartloading--pulse',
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
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'ready' },
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'loading-again' },
		],
	},
	{
		id: 'area-loading-sweep',
		story: 'oracle-areachartloading--sweep',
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
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'ready' },
			{ click: '#oracle-toggle', tail: 2500 },
			{ settle: true },
			{ shot: 'loading-again' },
		],
	},
	{
		id: 'area-loading-component-pulse',
		story: 'oracle-areachartloading--component-pulse',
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
		id: 'area-loading-component-sweep',
		story: 'oracle-areachartloading--component-sweep',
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
