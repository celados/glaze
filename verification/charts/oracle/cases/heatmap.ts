import type { OracleCase } from '../types'

// Probes of the heatmap hover parts: the tooltip box, sample cells across the grid, and the legend swatches.
export const heatmapTooltipProbes = {
	tooltip: '.ts-chart-tooltip',
}

export const heatmapDimmingProbes = {
	tooltip: '.ts-chart-tooltip',
	c1: 'rect[data-ts-key*="heatmap-cells-"][data-ts-key*=":6-3:"]',
	c2: 'rect[data-ts-key*="heatmap-cells-"][data-ts-key*=":12-3:"]',
	c3: 'rect[data-ts-key*="heatmap-cells-"][data-ts-key*=":18-3:"]',
	l0: '.ts-bkm-heatmap-legend-swatch-wrap:nth-child(1)',
	l2: '.ts-bkm-heatmap-legend-swatch-wrap:nth-child(3)',
	l4: '.ts-bkm-heatmap-legend-swatch-wrap:nth-child(5)',
}

const DIM_PARTS = Object.keys(heatmapDimmingProbes)
const CELL_PARTS = ['tooltip', 'c1', 'c2', 'c3']

export const cases: OracleCase[] = [
	{
		id: 'heatmap-default',
		story: 'oracle-heatmapchart--default',
		host: '[data-bkm-chart="heatmap"]',
		probes: heatmapTooltipProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.3, 0.5] },
			{ settle: true },
			{ shot: 'hover-cell' },
			{
				path: { from: [0.3, 0.5], to: [0.75, 0.5], ms: 1200 },
				trace: 'scrub',
				tail: 500,
				probes: ['tooltip'],
			},
			{
				path: { from: [0.75, 0.5], to: [0.15, 0.72], ms: 220 },
				trace: 'sweep',
				tail: 500,
				probes: ['tooltip'],
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 500, probes: ['tooltip'] },
			{ settle: true },
			{ shot: 'rest' },
			{ focus: true, trace: 'focus', tail: 400, probes: ['tooltip'] },
			{ key: 'ArrowRight', trace: 'key-right', tail: 400, probes: ['tooltip'] },
			{
				key: 'ArrowDown',
				trace: 'key-down',
				tail: 400,
				probes: ['tooltip'],
				staticReason:
					'The tooltip stays clamped to the top while the focused row changes.',
			},
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		id: 'heatmap-dimming',
		story: 'oracle-heatmapchart--dimming',
		host: '[data-bkm-chart="heatmap"]',
		probes: heatmapDimmingProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.27, 0.56] },
			{ settle: true },
			{ shot: 'hover-cell' },
			{
				path: { from: [0.27, 0.56], to: [0.46, 0.56], ms: 1200 },
				trace: 'scrub',
				tail: 600,
				probes: CELL_PARTS,
			},
			{
				path: { from: [0.46, 0.56], to: [0.68, 0.56], ms: 240 },
				trace: 'sweep',
				tail: 600,
				probes: DIM_PARTS,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600, probes: DIM_PARTS },
			{ settle: true },
			{ shot: 'rest' },
			{ hover: [0.916, 1.088] },
			{ settle: true },
			{ shot: 'hover-legend' },
			{ leave: true, tail: 500 },
			{ focus: true, trace: 'focus', tail: 500, probes: DIM_PARTS },
			{ key: 'ArrowRight', trace: 'key-right', tail: 500, probes: DIM_PARTS },
			{ key: 'ArrowDown', trace: 'key-down', tail: 500, probes: DIM_PARTS },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		id: 'heatmap-loading',
		story: 'oracle-heatmapchart--loading',
		host: '[data-bkm-chart="heatmap"]',
		probes: heatmapTooltipProbes,
		steps: [
			{ settle: true },
			{ shot: 'loading' },
			{ click: '#oracle-update', tail: 60 },
			{ settle: true },
			{ shot: 'ready' },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'ready-hover' },
			{ leave: true, tail: 400 },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
	{
		id: 'heatmap-separators',
		story: 'oracle-heatmapchart--separators',
		host: '[data-bkm-chart="heatmap"]',
		probes: heatmapTooltipProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.4, 0.5] },
			{ settle: true },
			{ shot: 'hover-cell' },
			{ leave: true, trace: 'leave', tail: 500, probes: ['tooltip'] },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
