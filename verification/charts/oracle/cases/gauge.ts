import type { OracleCase } from '../types'

// A gauge has no hover or focus: its parts that move are the notch polygons, through a value change (the native morph). The entrance (a CSS scale and fade per notch) is covered by the settled frame and its first-frame
// start is not traceable: a trace begins when the page has loaded, and the reference's own entrance start varies with that moment.
/** The track and active notches, by TanStack's own keys (the same on both sides). */
export const gaugeProbes = {
	track: 'g[data-ts-key="gauge:bg"] :is(path, rect)',
	active: 'g[data-ts-key="gauge:active"] :is(path, rect)',
}
const NOTCHES = Object.keys(gaugeProbes)

const steps: OracleCase['steps'] = [
	{ settle: true },
	{ shot: 'settled' },
	{
		click: '#oracle-update',
		trace: 'update',
		tail: 90,
		probes: NOTCHES,
	},
	{ settle: true },
	{ shot: 'updated' },
	{
		click: '#oracle-update',
		// Newly added notches enter after a stagger, unlike the immediately exiting notches.
		trace: 'update-back',
		tail: 2000,
		probes: NOTCHES,
	},
	{ settle: true },
	{ shot: 'restored' },
]

// Mount compensation reads the SSR animation origin during hydration and is reused by late ticks.
export const cases: OracleCase[] = [
	{
		id: 'gauge-arc',
		story: 'oracle-gaugechart--arc',
		startupClock: 'frozen',
		probes: gaugeProbes,
		steps,
	},
	{
		id: 'gauge-linear',
		story: 'oracle-gaugechart--linear',
		startupClock: 'frozen',
		probes: gaugeProbes,
		steps,
	},
	{
		id: 'gauge-linear-label',
		story: 'oracle-gaugechart--linear-label',
		startupClock: 'frozen',
		probes: gaugeProbes,
		steps,
	},
]
