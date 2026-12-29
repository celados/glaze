import type { OracleCase } from '../types'

import { effectUiRoute } from '../../../../scripts/chart-oracle/effect-ui.mjs'

const lastDigit =
	'[part=integer] [part~=digit]:last-child .digit__num:not([inert])'

export const cases: OracleCase[] = [
	{
		id: 'stat-flow',
		story: 'charts-statandprofit--stat',
		referenceUrl: effectUiRoute('stat-flow'),
		host: '.oracle-box',
		probes: {
			digit: {
				ref: `fk-bklit-stat-value >>> fk-bklit-stat-number >>> ${lastDigit}`,
				glaze: `number-flow-solid >>> ${lastDigit}`,
			},
		},
		steps: [
			{ settle: true },
			{ shot: 'initial' },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 1000,
				probes: ['digit'],
			},
			{ settle: true },
			{ shot: 'updated' },
		],
	},
	{
		id: 'profit-loss-line',
		story: 'charts-statandprofit--profit',
		referenceUrl: effectUiRoute('profit-loss-line'),
		host: '.ts-chart-host',
		probes: { crosshair: '.bkm-hov-x', tooltip: '.ts-chart-tooltip' },
		steps: [
			{ settle: true },
			{ shot: 'settled' },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'hovered' },
			{
				path: { from: [0.2, 0.5], to: [0.8, 0.5], ms: 900 },
				trace: 'scrub',
				probes: ['crosshair', 'tooltip'],
				tail: 400,
			},
		],
	},
]
