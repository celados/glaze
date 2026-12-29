import type { OracleCase } from '../types'

import { cartesianProbes } from './area'

const MAIN = {
	...cartesianProbes,
	users: '.ts-chart__line[data-ts-key^="line:users"]',
}

export const cases: OracleCase[] = [
	{
		id: 'line-brush',
		story: 'oracle-linechartbrush--brush',
		probes: MAIN,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			// Drag the strip's window handle in, then move the window; the main chart zooms to it (500 ms glide of paths and y domain).
			{
				click: '#oracle-resize',
				trace: 'resize',
				tail: 150,
				probes: ['users'],
			},
			{ settle: true },
			{ shot: 'resized' },
			{ click: '#oracle-move', trace: 'move', tail: 150, probes: ['users'] },
			{ settle: true },
			{ shot: 'moved' },
			{ hover: [0.5, 0.4] },
			{ settle: true },
			{ shot: 'hover' },
			{ leave: true, trace: 'leave', tail: 600 },
		],
	},
]
