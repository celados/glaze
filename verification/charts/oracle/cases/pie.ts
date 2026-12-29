import type { OraclePoint, OracleCase } from '../types'

// The docs demo pie: 280px, five slices of 4250, 3120, 2100, 1580 and 1050 starting at 9 o'clock (startAngle -PI/2 on d3's 12 o'clock zero), clockwise; the oracle host is the 800 x 280 wrapper around it.
const WRAP_W = 800
const SIZE = 280
/** The wrapper's left padding (3px) centres the chart 1.5px right of the wrapper's middle: see the reference files. */
const SHIFT_X = 1.5
/** A point at `radius` px from the pie's centre, `degrees` clockwise from 12 o'clock, as fractions of the wrapper. */
export const polarAt = (
	degrees: number,
	radius: number,
	box: { width: number; height: number } = { width: WRAP_W, height: SIZE },
	shiftX: number = SHIFT_X,
): OraclePoint => {
	const a = (degrees * Math.PI) / 180
	return [
		(box.width / 2 + shiftX + radius * Math.sin(a)) / box.width,
		(box.height / 2 - radius * Math.cos(a)) / box.height,
	]
}

/** Mid angle of each slice of the docs data (degrees clockwise from 12 o'clock). */
const MID = [-26.8, 82.9, 160.5, 215.3, 254.4]

/** The slice groups, by the reference's class names (the hover transform and dim land on them). */
export const pieProbes = Object.fromEntries(
	MID.map((_, i) => [`s${i}`, `g.bkm-pie-s${i}`]),
)
const SLICES = Object.keys(pieProbes)

export const cases: OracleCase[] = [
	{
		id: 'pie-default',
		story: 'oracle-piechart--default',
		probes: pieProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: polarAt(MID[0], 80) },
			{ settle: true },
			{ shot: 'hover-electronics' },
			{
				path: { from: polarAt(MID[0], 90), to: polarAt(MID[1], 90), ms: 1500 },
				trace: 'scrub',
				tail: 600,
				probes: SLICES,
			},
			{
				path: { from: polarAt(MID[3], 90), to: polarAt(MID[1], 90), ms: 220 },
				trace: 'sweep',
				tail: 700,
				probes: SLICES,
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
				probes: SLICES,
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: polarAt(MID[2], 80) },
			{ settle: true },
			{ shot: 'updated-hover' },
			{ leave: true, tail: 400 },
			{ focus: true, trace: 'focus', tail: 500, probes: SLICES },
			{ key: 'ArrowRight', trace: 'keys', tail: 500, probes: SLICES },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		// A donut: slice 1 grows, slice 2 stays, slice 3 pops 16px, the others translate 10px; the centre shows the total or the hovered slice.
		id: 'pie-donut',
		story: 'oracle-piechart--donut',
		probes: { ...pieProbes, center: '.ts-bkm-center-stat' },
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: polarAt(MID[1], 105) },
			{ settle: true },
			{ shot: 'hover-grow' },
			{
				path: {
					from: polarAt(MID[0], 105),
					to: polarAt(MID[3], 105),
					ms: 1500,
				},
				trace: 'scrub',
				tail: 600,
				probes: [...SLICES, 'center'],
			},
			{
				path: { from: polarAt(MID[4], 105), to: polarAt(MID[2], 105), ms: 220 },
				trace: 'sweep',
				tail: 700,
				probes: SLICES,
			},
			{ settle: true },
			{ shot: 'hover-none' },
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 900,
				probes: SLICES,
			},
			{ settle: true },
			{ shot: 'updated' },
			{ hover: polarAt(MID[3], 105) },
			{ settle: true },
			{ shot: 'updated-hover' },
			{ leave: true, tail: 400 },
			{ focus: true, trace: 'focus', tail: 500, probes: SLICES },
			{ key: 'ArrowRight', trace: 'keys', tail: 500, probes: SLICES },
			{ settle: true },
			{ shot: 'keyboard' },
		],
	},
	{
		// A pie with no `size`: the width comes from its column (360px), through bklit's ParentSize chain; the pie is 360px square.
		id: 'pie-fluid',
		story: 'oracle-piechart--fluid',
		probes: pieProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: polarAt(MID[1], 100, { width: WRAP_W, height: 360 }) },
			{ settle: true },
			{ shot: 'hover' },
			{ leave: true, trace: 'leave', tail: 600, probes: SLICES },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
