import type { OracleCase } from '../types'

// LiveLineChart mounts an inert LiveYLabels <Chart> before the interactive line <Chart> inside
// `[data-bkm-chart="liveline"]`. Interactive cases set `host` to `[data-bkm-chart="liveline"] > .ts-chart-host`
// so the oracle's `:hover` force and `svg.ts-chart` focus target the interactive chart; `live-line-momentum`
// uses `[data-bkm-chart="liveline"]` directly to assert the full host attribute and CSS-var contract.
const INTERACTIVE_HOST = '[data-bkm-chart="liveline"] > .ts-chart-host'
const ROOT_HOST = '[data-bkm-chart="liveline"]'

export const liveLineProbes = {
	crosshair: '.bkm-live-rule',
	dot: '.ts-chart__crosshair-marker',
	pill: '.ts-chart__crosshair-label--x',
	tooltip: '.bkm-live-tooltip',
	indicator: '.bkm-live-indicator',
	line: 'path[data-ts-key^="live:line:"]',
	tail: '.bkm-live-tail',
	pulse: '.bkm-pr-mask',
}

const HOVER = ['crosshair', 'dot', 'pill', 'tooltip', 'indicator']
const STREAM = ['line', 'tail', 'indicator']

export const cases: OracleCase[] = [
	{
		// The showcase demo: left Y axis, custom tooltip content, default pulsing live dot.
		// After `#oracle-update` the pulse ring runs an infinite 1.5s CSS animation, so post-tick
		// streaming (including the pulse overlay) is verified through per-frame traces.
		id: 'live-line-default',
		story: 'oracle-livelinechart--default',
		host: INTERACTIVE_HOST,
		probes: liveLineProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'hover-mid' },
			{
				path: { from: [0.2, 0.5], to: [0.8, 0.5], ms: 1200 },
				trace: 'scrub',
				tail: 600,
				probes: HOVER,
			},
			{
				path: { from: [0.8, 0.5], to: [0.2, 0.5], ms: 200 },
				trace: 'sweep',
				tail: 700,
				probes: HOVER,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			{ focus: true, trace: 'focus', tail: 500, probes: HOVER },
			{ key: 'ArrowRight', trace: 'keys', tail: 400, probes: HOVER },
			{ settle: true },
			{ shot: 'keyboard' },
			{
				click: '#oracle-update',
				trace: 'tick-1',
				tail: 900,
				probes: [...STREAM, 'pulse'],
			},
			{
				click: '#oracle-update',
				trace: 'tick-2',
				tail: 900,
				probes: [...STREAM, 'pulse'],
			},
		],
	},
	{
		// Right-hand Y axis, `nowOffsetUnits={1}`, `exaggerate`, default tooltip, `pulse={false}`:
		// verifies settled frames before and after streaming updates, hover across the tail, and keyboard focus.
		id: 'live-line-right',
		story: 'oracle-livelinechart--right',
		host: INTERACTIVE_HOST,
		probes: liveLineProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.45, 0.5] },
			{ settle: true },
			{ shot: 'hover' },
			{
				path: { from: [0.15, 0.5], to: [0.75, 0.5], ms: 1000 },
				trace: 'scrub',
				tail: 600,
				probes: HOVER,
			},
			{ leave: true, trace: 'leave', tail: 500 },
			{ settle: true },
			{
				click: '#oracle-update',
				trace: 'tick-1',
				tail: 1500,
				probes: STREAM,
			},
			{ settle: true },
			{ shot: 'updated-1' },
			{
				click: '#oracle-update',
				trace: 'tick-2',
				tail: 1500,
				probes: STREAM,
			},
			{ settle: true },
			{ shot: 'updated-2' },
			{ hover: [0.55, 0.5] },
			{ settle: true },
			{ shot: 'updated-hover' },
			{ leave: true, tail: 400 },
			{ focus: true, trace: 'focus', tail: 500, probes: HOVER },
			{ key: 'ArrowRight', trace: 'keys', tail: 400, probes: HOVER },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		// Momentum colors (`up` -> `down`) and `paused` toggle; uses the root `[data-bkm-chart="liveline"]`
		// host so every `data-gc-*` attribute and `--gc-live-*` custom property is checked against the reference.
		id: 'live-line-momentum',
		story: 'oracle-livelinechart--momentum',
		host: ROOT_HOST,
		probes: liveLineProbes,
		steps: [
			{ settle: true },
			{ shot: 'up-initial' },
			{ click: '#oracle-pause', tail: 100 },
			{ click: '#oracle-update', tail: 200 },
			{ settle: true },
			{ shot: 'paused-ignores-tick' },
			{ click: '#oracle-pause', tail: 100 },
			{
				click: '#oracle-update',
				trace: 'drop-1',
				tail: 1500,
				probes: STREAM,
			},
			{ settle: true },
			{ shot: 'drop-1' },
			{
				click: '#oracle-update',
				trace: 'drop-2',
				tail: 1500,
				probes: STREAM,
			},
			{ settle: true },
			{ shot: 'down-momentum' },
		],
	},
]
