import type { OracleCase, OracleStep } from '../types'

import { effectUiRoute } from '../../../../scripts/chart-oracle/effect-ui.mjs'

const host = { ref: '[data-effect-radial]', glaze: '[data-gc-radial]' }
const probes = {
	scrubber: '[data-radial-scrubber]',
	mark: '[data-radial-mark]',
	axis: '[data-radial-layer=axis]',
	cursor: '[data-radial-cursor]',
}

const names = [
	'overview',
	'today-vs-yesterday',
	'time-axis',
	'categories',
	'angular-rings',
	'patterned-dots',
] as const
export const cases: OracleCase[] = names.map((name) => {
	const moving = !['categories', 'angular-rings'].includes(name)
	const steps: OracleStep[] = [
		{ settle: true },
		{ shot: 'settled' },
		{
			entrance: {
				replay: '#oracle-replay',
				target: '[data-radial-svg]',
				at: [0.25, 0.5, 0.75],
				name: 'curtain',
			},
		},
		{ settle: true },
	]
	if (
		['overview', 'categories', 'angular-rings', 'patterned-dots'].includes(name)
	)
		steps.push(
			{
				entrance: {
					replay: '#oracle-replay',
					target: '[data-radial-enter-bin="0"]',
					at: [0.25, 0.5, 0.75],
					name: 'bin-fade',
				},
			},
			{ settle: true },
		)
	if (!moving)
		steps.push(
			{
				path: {
					from: name === 'angular-rings' ? [0.5, 0.2] : [0.75, 0.3],
					to: name === 'angular-rings' ? [0.5, 0.5] : [0.8, 0.7],
					ms: 600,
				},
				trace: 'bin-hover',
				tail: 500,
				probes: ['mark', 'axis'],
			},
			{ settle: true },
			{ shot: 'bin-hovered' },
			{ leave: true },
			{ settle: true },
		)
	if (moving)
		steps.push(
			{ hover: [0.75, 0.3] },
			{ settle: true },
			{ shot: 'hovered' },
			{
				path: { from: [0.75, 0.3], to: [0.8, 0.7], ms: 600 },
				trace: 'scrub',
				tail: 600,
				probes:
					name === 'today-vs-yesterday' || name === 'time-axis'
						? ['scrubber', 'cursor']
						: ['scrubber', 'mark'],
			},
			{ leave: true, trace: 'leave', tail: 600, probes: ['scrubber'] },
		)
	steps.push(
		{ focus: '[data-radial-svg]' },
		{
			key: 'Home',
			trace: 'select-first',
			tail: 600,
			probes:
				name === 'today-vs-yesterday' || name === 'time-axis'
					? ['scrubber', 'cursor', 'axis']
					: ['mark', 'axis'],
		},
		{ settle: true },
		{ shot: 'keyboard-first' },
		{ key: 'End' },
		{ settle: true },
		{ shot: 'keyboard-last' },
		{ key: 'Escape' },
		{ settle: true },
		{ shot: 'cleared' },
	)
	if (name !== 'time-axis')
		steps.push(
			{
				focus: {
					ref: '[data-bkm-legend-index="0"]',
					glaze: '.gc-radial-legend button:first-child',
				},
				...(name === 'today-vs-yesterday' ? {} : { trace: 'legend' }),
				tail: 500,
				probes: ['mark'],
			},
			{ settle: true },
			{ shot: 'legend-focused' },
		)
	return {
		id: `radial-${name}`,
		story: `oracle-radial--${name}`,
		referenceUrl: effectUiRoute(`radial-${name}`),
		host,
		probes,
		steps,
	}
})

cases.push({
	id: 'radial-controlled',
	story: 'oracle-radial--controlled',
	referenceUrl: effectUiRoute('radial-controlled'),
	host,
	probes,
	steps: [
		{ settle: true },
		{ shot: 'controlled-initial' },
		{
			click: '#oracle-update',
			trace: 'controlled-change',
			tail: 600,
			probes: ['scrubber', 'cursor'],
		},
		{ settle: true },
		{ shot: 'controlled-updated' },
	],
})
