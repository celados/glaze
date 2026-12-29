import type { OracleCase } from '../types'

import { polarAt } from './pie'

// The docs demo rings: 320px, six rings from radius 60 (thickness 12, gap 6) scaled by 152 / 162 to fit; the oracle host is the 800 x 320 wrapper around it.
const BOX = { width: 800, height: 320 }
const FIT = 152 / 162
/** Mid radius of ring `index` in px. */
const ringRadius = (index: number): number => (66 + 18 * index) * FIT

/** The ring groups (track and progress arc of each ring), by the reference's class names. */
export const ringProbes = Object.fromEntries(
	Array.from({ length: 6 }, (_, i) => [`r${i}`, `g.bkm-rg-${i}`]),
)
const RINGS = Object.keys(ringProbes)

export const cases: OracleCase[] = [
	{
		id: 'ring-default',
		story: 'oracle-ringchart--default',
		probes: ringProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: polarAt(30, ringRadius(1), BOX) },
			{ settle: true },
			{ shot: 'hover-paid' },
			{
				path: {
					from: polarAt(30, ringRadius(0), BOX),
					to: polarAt(30, ringRadius(5), BOX),
					ms: 1500,
				},
				trace: 'scrub',
				tail: 600,
				probes: RINGS,
			},
			{
				path: {
					from: polarAt(210, ringRadius(5), BOX),
					to: polarAt(210, ringRadius(1), BOX),
					ms: 220,
				},
				trace: 'sweep',
				tail: 700,
				probes: RINGS,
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
				probes: RINGS,
			},
			{ settle: true },
			{ shot: 'updated' },
			// An outer ring: with an inner ring hovered, one anti-aliased rim pixel of the pushed outer rings flips between two captures of the reference itself (see solid-translation.md).
			{ hover: polarAt(120, ringRadius(4), BOX) },
			{ settle: true },
			{ shot: 'updated-hover' },
			{ leave: true, tail: 400 },
			{
				focus: true,
				trace: 'focus',
				tail: 500,
				probes: RINGS,
				staticReason:
					'The focus outline changes, while ring geometry and opacity stay fixed until an arrow key.',
			},
			{ key: 'ArrowRight', trace: 'keys', tail: 500, probes: RINGS },
			// The last ring: the outer rings of an inner one flicker a rim pixel (see above).
			{ key: 'End', tail: 30 },
			{ settle: true },
			{ shot: 'keyboard-last' },
		],
	},
	{
		// Rings with no `size`: the width comes from their column (360px); the rings (radius 60 + 6 x 18 = 162 at most) fit it unscaled, ring 1 is 78 to 90px from the centre.
		id: 'ring-fluid',
		story: 'oracle-ringchart--fluid',
		probes: ringProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: polarAt(30, 84, { width: 800, height: 360 }) },
			{ settle: true },
			{ shot: 'hover' },
			{ leave: true, trace: 'leave', tail: 600, probes: RINGS },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
