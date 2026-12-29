import type { OracleCase, OracleStep } from '../types'

import { effectUiRoute } from '../../../../scripts/chart-oracle/effect-ui.mjs'

const sparklineHost = {
	ref: '[data-effect-sparkline]',
	glaze: '[data-gc-sparkline]',
}

const sparklineFocusTarget = {
	ref: '[data-effect-sparkline] > svg[tabindex="0"]',
	glaze: '[data-gc-sparkline] > svg[tabindex="0"]',
}

/**
 * Full lifecycle steps for primary sparkline kinds: entrance, hover, scrub, sweep,
 * leave, fixed-domain data update, and keyboard navigation (ArrowRight, ArrowLeft, Home, End, Escape).
 */
const fullSteps = (
	updateProbes: string[],
	scrubProbes: string[],
	sweepProbes: string[] = scrubProbes,
	options: {
		readonly midEntrance?: string
		readonly focusRingShot?: boolean
	} = {},
): OracleStep[] => [
	{ settle: true },
	{ shot: 'entrance' },
	...(options.midEntrance
		? [
				{
					entrance: {
						replay: '#oracle-replay',
						target: '[data-sparkline-entrance]',
						at: [0.25, 0.5, 0.75],
						name: options.midEntrance,
					},
				} satisfies OracleStep,
				{ settle: true } satisfies OracleStep,
			]
		: []),
	{ hover: [0.5, 0.5] },
	{ settle: true },
	{ shot: 'hover-mid' },
	{
		path: { from: [0.1, 0.5], to: [0.9, 0.5], ms: 900 },
		trace: 'scrub',
		tail: 400,
		probes: scrubProbes,
	},
	{
		path: { from: [0.9, 0.5], to: [0.1, 0.5], ms: 180 },
		trace: 'sweep',
		tail: 500,
		probes: sweepProbes,
	},
	{ settle: true },
	{ shot: 'after-sweep' },
	{ leave: true, trace: 'leave', tail: 500, probes: updateProbes },
	{ settle: true },
	{ shot: 'rest' },
	{
		click: '#oracle-update',
		trace: 'update',
		tail: 700,
		probes: updateProbes,
	},
	{ settle: true },
	{ shot: 'updated' },
	{
		focus: true,
		trace: 'focus',
		tail: 200,
		probes: updateProbes,
		staticReason:
			'Focusing shows the outline, while the series stays fixed until keyboard navigation.',
	},
	{
		key: 'ArrowRight',
		trace: 'key-right',
		tail: 500,
		probes: ['guide', 'dot'],
	},
	...(options.focusRingShot
		? [
				{ settle: true } satisfies OracleStep,
				{ shot: 'keyboard-focus-ring', showFocus: true } satisfies OracleStep,
			]
		: []),
	{ key: 'End', trace: 'key-end', tail: 500, probes: ['guide', 'dot'] },
	{ settle: true },
	{ shot: 'keyboard-end' },
	{ key: 'ArrowLeft', trace: 'key-left', tail: 400, probes: ['guide', 'dot'] },
	{ key: 'Home', trace: 'key-home', tail: 500, probes: ['guide', 'dot'] },
	{ settle: true },
	{ shot: 'keyboard-home' },
	{ key: 'Escape', trace: 'key-escape', tail: 500, probes: updateProbes },
	{ settle: true },
	{ shot: 'keyboard-rest' },
]

const crosshairSteps: OracleStep[] = [
	{ settle: true },
	{ shot: 'entrance' },
	{ hover: [0.5, 0.5] },
	{ settle: true },
	{ shot: 'hover-mid' },
	{
		path: { from: [0.15, 0.5], to: [0.85, 0.5], ms: 500 },
		trace: 'scrub',
		tail: 400,
		probes: ['guide', 'dot'],
	},
	{ leave: true, trace: 'leave', tail: 500, probes: ['stroke'] },
	{ settle: true },
	{ shot: 'rest' },
]

const hoverFeelSteps: OracleStep[] = [
	{ settle: true },
	{ shot: 'entrance' },
	{ hover: [0.2, 0.5] },
	{ settle: true },
	{ shot: 'hover-start' },
	{
		path: { from: [0.2, 0.5], to: [0.85, 0.5], ms: 200 },
		trace: 'sweep',
		tail: 500,
		probes: ['guide', 'dot'],
	},
	{ settle: true },
	{ shot: 'hover-end' },
	{ leave: true, trace: 'leave', tail: 500, probes: ['stroke'] },
	{ settle: true },
	{ shot: 'rest' },
]

export const cases: OracleCase[] = [
	{
		id: 'sparkline-area',
		referenceUrl: effectUiRoute('sparkline-area'),
		story: 'oracle-sparklinechart--area',
		host: sparklineHost,
		focusTarget: sparklineFocusTarget,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
			fill: '[data-sparkline-fill]',
		},
		steps: fullSteps(['stroke', 'fill'], ['guide', 'dot'], ['guide', 'dot'], {
			midEntrance: 'reveal',
			focusRingShot: true,
		}),
	},
	{
		id: 'sparkline-line',
		referenceUrl: effectUiRoute('sparkline-line'),
		story: 'oracle-sparklinechart--line',
		host: sparklineHost,
		focusTarget: sparklineFocusTarget,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
			endDot: '[data-sparkline-entrance] > circle',
		},
		steps: [
			...fullSteps(['stroke'], ['guide', 'dot']),
			{ hover: [0.4, 0.5] },
			{ settle: true },
			{ shot: 'enddot-hidden' },
			{
				leave: true,
				trace: 'enddot-return',
				tail: 500,
				probes: ['endDot', 'stroke'],
			},
			{ settle: true },
			{ shot: 'enddot-rest' },
		],
	},
	{
		id: 'sparkline-bar',
		referenceUrl: effectUiRoute('sparkline-bar'),
		story: 'oracle-sparklinechart--bar',
		host: sparklineHost,
		focusTarget: sparklineFocusTarget,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			fill: '[data-sparkline-fill]',
			highlight: '[data-sparkline-highlight]',
		},
		steps: fullSteps(['fill'], ['guide', 'dot'], ['guide', 'dot', 'highlight']),
	},
	{
		id: 'sparkline-crosshair-solid',
		referenceUrl: effectUiRoute('sparkline-crosshair-solid'),
		story: 'oracle-sparklinechart--crosshair-solid',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: crosshairSteps,
	},
	{
		id: 'sparkline-crosshair-dashed',
		referenceUrl: effectUiRoute('sparkline-crosshair-dashed'),
		story: 'oracle-sparklinechart--crosshair-dashed',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: crosshairSteps,
	},
	{
		id: 'sparkline-crosshair-gradient',
		referenceUrl: effectUiRoute('sparkline-crosshair-gradient'),
		story: 'oracle-sparklinechart--crosshair-gradient',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: crosshairSteps,
	},
	{
		id: 'sparkline-crosshair-none',
		referenceUrl: effectUiRoute('sparkline-crosshair-none'),
		story: 'oracle-sparklinechart--crosshair-none',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: crosshairSteps,
	},
	{
		id: 'sparkline-hover-default',
		referenceUrl: effectUiRoute('sparkline-hover-default'),
		story: 'oracle-sparklinechart--hover-default',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: hoverFeelSteps,
	},
	{
		id: 'sparkline-hover-snappy',
		referenceUrl: effectUiRoute('sparkline-hover-snappy'),
		story: 'oracle-sparklinechart--hover-snappy',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: hoverFeelSteps,
	},
	{
		id: 'sparkline-hover-instant',
		referenceUrl: effectUiRoute('sparkline-hover-instant'),
		story: 'oracle-sparklinechart--hover-instant',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: hoverFeelSteps,
	},
	{
		id: 'sparkline-synced',
		referenceUrl: effectUiRoute('sparkline-synced'),
		story: 'oracle-sparklinechart--synced',
		host: {
			ref: '[data-effect-sparkline-group]',
			glaze: '[data-gc-sparkline-group]',
		},
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
		},
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ hover: [0.5, 0.15] },
			{ settle: true },
			{ shot: 'hover-synced' },
			{
				path: { from: [0.15, 0.15], to: [0.85, 0.15], ms: 600 },
				trace: 'scrub-synced',
				tail: 400,
				probes: ['guide', 'dot'],
			},
			{ leave: true, trace: 'leave', tail: 500, probes: ['stroke'] },
			{ settle: true },
			{ shot: 'rest' },
		],
	},
	{
		id: 'sparkline-resize',
		referenceUrl: effectUiRoute('sparkline-resize'),
		story: 'oracle-sparklinechart--resize',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
			fill: '[data-sparkline-fill]',
		},
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{ click: '#oracle-resize' },
			{ settle: true },
			{ shot: 'resized-narrow' },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'resized-hover' },
			{
				path: { from: [0.15, 0.5], to: [0.85, 0.5], ms: 400 },
				trace: 'resized-scrub',
				tail: 400,
				probes: ['guide', 'dot'],
			},
			{ leave: true, trace: 'leave', tail: 500, probes: ['stroke', 'fill'] },
			{ settle: true },
			{ click: '#oracle-resize' },
			{ settle: true },
			{ shot: 'resized-wide' },
		],
	},
	{
		id: 'sparkline-resize-hovered',
		referenceUrl: effectUiRoute('sparkline-resize-hovered'),
		story: 'oracle-sparklinechart--resize-hovered',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
			fill: '[data-sparkline-fill]',
		},
		steps: [
			{ settle: true },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'hovered-wide' },
			{
				click: '#oracle-resize',
				trace: 'resize-while-hovered',
				tail: 500,
				probes: ['guide', 'dot'],
			},
			{ settle: true },
			{ shot: 'hovered-narrow' },
		],
	},
	{
		id: 'sparkline-controlled-initial',
		referenceUrl: effectUiRoute('sparkline-controlled-initial'),
		story: 'oracle-sparklinechart--controlled-initial',
		host: sparklineHost,
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
			fill: '[data-sparkline-fill]',
		},
		steps: [{ settle: true }, { shot: 'first-mount-controlled' }],
	},
	{
		id: 'sparkline-reduced-motion',
		referenceUrl: effectUiRoute('sparkline-reduced-motion'),
		story: 'oracle-sparklinechart--reduced-motion',
		host: sparklineHost,
		reducedMotion: 'reduce',
		probes: {
			guide: '[data-sparkline-guide]',
			dot: '[data-sparkline-dot]',
			stroke: '[data-sparkline-stroke]',
			fill: '[data-sparkline-fill]',
		},
		steps: [
			{ settle: true },
			{ shot: 'entrance' },
			{
				entrance: {
					replay: '#oracle-replay',
					target: '[data-sparkline-entrance]',
					at: [0.25, 0.5, 0.75],
					name: 'fade',
				},
			},
			{ settle: true },
			{ hover: [0.5, 0.5] },
			{ settle: true },
			{ shot: 'hover-mid' },
			{
				path: { from: [0.2, 0.5], to: [0.85, 0.5], ms: 200 },
				trace: 'sweep',
				tail: 200,
				probes: ['guide', 'dot'],
			},
			{ leave: true, trace: 'leave', tail: 200, probes: ['stroke', 'fill'] },
			{ settle: true },
			{ shot: 'rest' },
			{
				click: '#oracle-update',
				trace: 'update',
				tail: 200,
				probes: ['stroke', 'fill'],
			},
			{ settle: true },
			{ shot: 'updated' },
		],
	},
]
