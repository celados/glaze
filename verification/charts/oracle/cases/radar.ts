import type { OracleCase } from '../types'

import { polarAt } from './pie'

// The docs demo radar: 400px, margin 60 (radius 140), five metrics 72 degrees apart from 12 o'clock, four series; the oracle host is the 800 x 400 wrapper around it.
const BOX = { width: 800, height: 400 }
/** The wrapper's 4px left padding centres the radar 2px right of the wrapper's middle. */
const at = (degrees: number, radius: number) => polarAt(degrees, radius, BOX, 2)

/** The series groups (polygon and vertex dots of each), by the reference's class names: the hover scale, emphasis and dim land on them. */
export const radarProbes = {
	...Object.fromEntries(
		Array.from({ length: 4 }, (_, i) => [
			`area${i}`,
			`g.bkm-radar-area.bkm-radar-s${i}`,
		]),
	),
	...Object.fromEntries(
		Array.from({ length: 4 }, (_, i) => [
			`dots${i}`,
			`g.bkm-radar-dot.bkm-radar-s${i}`,
		]),
	),
}
const PARTS = Object.keys(radarProbes)

const SHOTS: OracleCase['steps'] = [
	{ settle: true },
	{ shot: 'entrance' },
	// Inside the Newsletter polygon only (its 90 and 92 spikes at the second and third spoke).
	{ hover: at(144, 110) },
	{ settle: true },
	{ shot: 'hover-newsletter' },
	{ leave: true, tail: 60 },
	{ settle: true },
	{ shot: 'rest' },
	{ click: '#oracle-update', tail: 60 },
	{ settle: true },
	{ shot: 'updated' },
	{ hover: at(0, 110) },
	{ settle: true },
	{ shot: 'updated-hover' },
	{ leave: true, tail: 60 },
	{ focus: true, tail: 30 },
	{ key: 'ArrowRight', tail: 30 },
	{ settle: true },
	{ shot: 'keyboard' },
]

export const cases: OracleCase[] = [
	{
		// The docs demo: hover controlled from React state, so settled frames only (see radar-hover).
		id: 'radar-default',
		story: 'oracle-radarchart--default',
		probes: radarProbes,
		steps: SHOTS,
	},
	{
		// The same chart managing its own hover: the hover parts' motion, frame by frame.
		id: 'radar-hover',
		story: 'oracle-radarchart--hover',
		probes: radarProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: at(144, 110) },
			{ settle: true },
			{ shot: 'hover-newsletter' },
			// Each traced path starts where the pointer already is: a hover change in the first frame of a trace lands a frame earlier or later from run to run, even on the reference itself.
			{
				path: {
					from: at(144, 110),
					to: at(0, 110),
					ms: 1500,
				},
				trace: 'scrub',
				tail: 600,
				probes: PARTS,
			},
			{
				path: {
					from: at(0, 110),
					to: at(216, 100),
					ms: 220,
				},
				trace: 'sweep',
				tail: 700,
				probes: PARTS,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 900,
				probes: PARTS,
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: at(0, 110) },
			{ settle: true },
			{ shot: 'updated-hover' },
			{ leave: true, tail: 400 },
			{ focus: true, trace: 'focus', tail: 500, probes: PARTS },
			{ key: 'ArrowRight', trace: 'keys', tail: 500, probes: PARTS },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		// A radar with no `size`: it fills its column (360px) at a 1:1 aspect ratio.
		id: 'radar-fluid',
		story: 'oracle-radarchart--fluid',
		probes: radarProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: polarAt(144, 100, { width: 800, height: 360 }, 2) },
			{ settle: true },
			{ shot: 'hover' },
			{ leave: true, trace: 'leave', tail: 600, probes: PARTS },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
