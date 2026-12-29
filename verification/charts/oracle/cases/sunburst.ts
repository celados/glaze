import type { OracleCase, OraclePoint } from '../types'

// Helper: point at clockwise degrees from 12 o'clock and radius `r` px inside a 440px sunburst centred in an 800px wrapper (3px left pad).
const sunburstAt = (
	deg: number,
	r: number,
	size: number,
	boxHeight: number,
): OraclePoint => {
	const rad = ((deg - 90) * Math.PI) / 180
	const cx = 800 / 2 + 1.5
	const cy = size / 2
	return [(cx + Math.cos(rad) * r) / 800, (cy + Math.sin(rad) * r) / boxHeight]
}

const sunburstProbes = {
	a0: '.bk-sb-a0',
	a1: '.bk-sb-a1',
	a10: '.bk-sb-a10',
	a17: '.bk-sb-a17',
	p0: '.bk-sb-p0',
	p10: '.bk-sb-p10',
	hub: '.bk-sunburst-hub path',
}

const compactProbes = {
	a0: '.bk-sb-a0',
	a1: '.bk-sb-a1',
	a3: '.bk-sb-a3',
	p0: '.bk-sb-p0',
}

// 440px stage + ~28px hint = 468px wrapper height.
const DEFAULT_H = 468

export const cases: OracleCase[] = [
	{
		id: 'sunburst-default',
		story: 'oracle-sunburstchart--default',
		probes: sunburstProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			// Hover inner ring of Product (angle 65°, radius 30px).
			{ hover: sunburstAt(65, 30, 440, DEFAULT_H) },
			{ settle: true },
			{ shot: 'hover-product' },
			// Slow radial scrub from Product (ring 1) outward to Enterprise (ring 2) and EMEA (ring 3).
			{
				path: {
					from: sunburstAt(55, 30, 440, DEFAULT_H),
					to: sunburstAt(55, 130, 440, DEFAULT_H),
					ms: 1000,
				},
				trace: 'scrub',
				tail: 600,
			},
			// Fast sweep across branches (Product -> Services), staying away from the center origin.
			{ hover: sunburstAt(60, 80, 440, DEFAULT_H) },
			{ settle: true },
			{
				path: {
					from: sunburstAt(60, 80, 440, DEFAULT_H),
					to: sunburstAt(190, 80, 440, DEFAULT_H),
					ms: 260,
				},
				trace: 'sweep',
				tail: 700,
			},
			{ settle: true },
			{ shot: 'after-sweep' },
			{ leave: true, trace: 'leave', tail: 600 },
			{ settle: true },
			{ shot: 'rest' },
			// Drill down into Product by clicking its sector, then zoom back out via the center hub.
			{ click: '.bk-sb-a0', tail: 1000 },
			{ settle: true },
			{ shot: 'zoomed-in' },
			{ click: '.bk-sunburst-hub path', tail: 1000 },
			{ settle: true },
			{ shot: 'zoomed-out' },
			// Keyboard navigation + Enter drill-in + Escape drill-out.
			{
				focus: true,
				trace: 'focus',
				tail: 500,
				staticReason:
					'Focusing the chart leaves its sectors in place until keyboard navigation.',
			},
			{ key: 'ArrowRight', trace: 'keys', tail: 500 },
			{ settle: true },
			{ shot: 'keyboard-focus' },
			{ key: 'Enter', trace: 'key-zoom-in', tail: 1000 },
			{ settle: true },
			{ shot: 'keyboard-zoomed' },
			// Drilling in replaces the SVG, so focus its successor before pressing Escape.
			{ focus: true },
			{
				key: 'Escape',
				trace: 'key-zoom-out',
				tail: 1000,
				probes: ['a10', 'a17', 'hub'],
			},
			{ settle: true },
			{ shot: 'keyboard-rest' },
		],
	},
	{
		id: 'sunburst-compact',
		story: 'oracle-sunburstchart--compact',
		probes: compactProbes,
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: sunburstAt(90, 50, 360, 360) },
			{ settle: true },
			{ shot: 'hover' },
			{ leave: true, trace: 'leave', tail: 500 },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
]
