import type { OracleCase } from '../types'

// Probes on the reference's classes / data-ts-key selectors; the oracle renames `bkm` -> `gc` on the Glaze side.
const sankeyProbes = {
	node0: 'g[data-ts-key="sankey:sankey-node-0"] > rect',
	node6: 'g[data-ts-key="sankey:sankey-node-6"] > rect',
	node11: 'g[data-ts-key="sankey:sankey-node-11"] > rect',
	flow0: 'g[data-ts-key="sankey:flow"] > path:nth-of-type(1)',
	flow18: 'g[data-ts-key="sankey:flow"] > path:nth-of-type(19)',
	tooltip: '.ts-chart-tooltip.bkm-sankey-tooltip',
}

const compactProbes = {
	node0: 'g[data-ts-key="sankey:sankey-node-0"] > rect',
	node2: 'g[data-ts-key="sankey:sankey-node-2"] > rect',
	node4: 'g[data-ts-key="sankey:sankey-node-4"] > rect',
	flow0: 'g[data-ts-key="sankey:flow"] > path:nth-of-type(1)',
	tooltip: '.ts-chart-tooltip.bkm-sankey-tooltip',
}

export const cases: OracleCase[] = [
	{
		id: 'sankey-default',
		story: 'oracle-sankeychart--default',
		host: '[data-bkm-chart="sankey"]',
		probes: sankeyProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			// Left column (source nodes) sits at x ≈ 0.235; Organic Search is the top node.
			{ hover: [0.235, 0.18] },
			{ settle: true },
			{ shot: 'hover-node' },
			// Hover a flow ribbon between left and middle columns.
			{ hover: [0.36, 0.24] },
			{ settle: true },
			{ shot: 'hover-flow' },
			// Slow scrub across source node -> flow ribbon -> landing node (stays on hit targets without crossing 24px vertical gaps).
			{ hover: [0.235, 0.18] },
			{ settle: true },
			{
				path: { from: [0.235, 0.18], to: [0.5, 0.25], ms: 1200 },
				trace: 'scrub',
				tail: 600,
			},
			// Fast sweep from middle column across flows to outcome column.
			{
				path: { from: [0.5, 0.25], to: [0.765, 0.52], ms: 240 },
				trace: 'sweep',
				tail: 700,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			{ click: '#oracle-update', trace: 'update', tail: 800 },
			{ settle: true },
			{ shot: 'updated' },
			{ hover: [0.5, 0.48] },
			{ settle: true },
			{ shot: 'updated-hover' },
			{ leave: true, tail: 500 },
			{ focus: true, trace: 'focus', tail: 500 },
			{ key: 'ArrowRight', trace: 'keys', tail: 500 },
			{ key: 'ArrowRight', tail: 300 },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		id: 'sankey-horizontal',
		story: 'oracle-sankeychart--horizontal',
		host: '[data-bkm-chart="sankey"]',
		probes: compactProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.235, 0.35] },
			{ settle: true },
			{ shot: 'hover-node' },
			{
				path: { from: [0.235, 0.35], to: [0.765, 0.35], ms: 300 },
				trace: 'sweep',
				tail: 600,
			},
			{ leave: true, trace: 'leave', tail: 500 },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
