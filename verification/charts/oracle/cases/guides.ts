import type { OracleCase } from '../types'

import { effectUiRoute } from '../../../../scripts/chart-oracle/effect-ui.mjs'

const guideProbe = (part: string, selector = '') => ({
	ref: `.bklit-guide-${part}${selector}`,
	glaze: `.gc-guide-${part}${selector}`,
})

// The Effect UI reference paints line, band edges, then bar dots; the migrated React
// chart (Glaze's base) paints bars first. Match semantic dots rather than DOM array order.
// These fixtures have one circle per dot and no active-marker rings.
const composedDot = (refIndex: number, glazeIndex: number) => ({
	ref: `.bkm-hov-dot:nth-child(${refIndex} of .bkm-hov-dot) circle`,
	glaze: `.gc-hov-dot:nth-child(${glazeIndex} of .gc-hov-dot) circle`,
})
const composedDots = {
	lineDot: composedDot(1, 2),
	bandLowerDot: composedDot(2, 3),
	bandUpperDot: composedDot(3, 4),
	// Keep extra dots in the comparison too: a missing/unexpected fifth dot must fail.
	barDot: {
		ref: '.bkm-hov-dot:nth-child(n+4 of .bkm-hov-dot) circle',
		glaze:
			'.gc-hov-dot:is(:nth-child(1 of .gc-hov-dot), :nth-child(n+5 of .gc-hov-dot)) circle',
	},
}

export const cases: OracleCase[] = [
	'line',
	'area',
	'composed',
	'bar',
	'band-interaction',
	'band-standalone',
	'band-variants',
	'bar-horizontal',
	'composed-interactive',
	'deadline-edges',
	'zoomed',
].map((kind) => {
	const standalone = kind === 'band-standalone'
	const horizontal = kind === 'bar-horizontal'
	const composed = kind === 'composed' || kind === 'composed-interactive'
	const bandKeyboard = kind === 'band-interaction' || kind === 'band-standalone'
	const probes = {
		trend: guideProbe('trendLine'),
		band: guideProbe('band', ' path'),
		weekends: guideProbe('weekends', ' > path'),
		deadline: guideProbe('deadline'),
		deadlineLabel: guideProbe('deadline', ' text'),
		crosshair: '.bkm-hov-x',
		...(composed ? composedDots : { dot: '.bkm-hov-dot circle' }),
		...(horizontal ? { tooltip: '.ts-chart-tooltip' } : {}),
	}
	return {
		id: `guides-${kind}`,
		story: `charts-chartguides--${kind}`,
		referenceUrl: effectUiRoute(`guides-${kind}`),
		host: '.ts-chart-host',
		...(bandKeyboard ? { focusTarget: '.ts-chart-host svg.ts-chart' } : {}),
		probes,
		steps: [
			{ settle: true },
			{ shot: 'settled' },
			{
				hover: [
					standalone ? 0.22 : kind === 'composed-interactive' ? 0.58 : 0.5,
					0.5,
				],
			},
			{ settle: true },
			...(!standalone ? [{ shot: 'hover' }] : []),
			{
				path: {
					from: horizontal ? [0.5, 0.2] : [0.2, 0.5],
					to: horizontal ? [0.5, 0.8] : [standalone ? 0.32 : 0.8, 0.5],
					ms: 900,
				},
				trace: 'scrub',
				...(composed ? { probes: Object.keys(probes) } : {}),
				tail: 400,
			},
			...(bandKeyboard
				? [
						{ leave: true as const, tail: 400 },
						{ focus: true as const },
						{
							key: 'ArrowRight',
							trace: 'keyboard',
							tail: 400,
							probes: ['crosshair', 'dot'],
						},
					]
				: []),
		],
	}
})
