import * as stylex from '@stylexjs/stylex'

import { colors, font, layer, shape } from './tokens.stylex'

// The chart look's tokens: the `--chart-*` properties `chart.css` and the chart definitions read
// (the names bklit's charts use, so the ported CSS reads them unchanged). Chart colors are bklit's
// defaults (fluid-effect-ui): a stone ramp in light, zinc in dark, as `light-dark()` so they follow
// the region's `color-scheme` like Glaze's system themes. The tooltip surface is Glaze's: popover
// background, foreground, muted text, item radius and the sans font.
const ld = (light: string, dark: string) => `light-dark(${light}, ${dark})`

const stone = {
	s50: 'oklch(98.5% 0.001 106.423)',
	s100: 'oklch(97% 0.001 106.424)',
	s200: 'oklch(92.3% 0.003 48.717)',
	s300: 'oklch(86.9% 0.005 56.366)',
	s400: 'oklch(70.9% 0.01 56.259)',
	s500: 'oklch(55.3% 0.013 58.071)',
	s700: 'oklch(37.4% 0.01 67.558)',
}
const zinc = {
	s200: 'oklch(92% 0.004 286.32)',
	s300: 'oklch(87.1% 0.006 286.286)',
	s400: 'oklch(70.5% 0.015 286.067)',
	s500: 'oklch(55.2% 0.016 285.938)',
	s600: 'oklch(44.2% 0.017 285.786)',
	s700: 'oklch(37% 0.013 285.805)',
	s900: 'oklch(21% 0.006 285.885)',
}

export const chartStyles = stylex.create({
	root: {
		'--chart-1': ld(stone.s700, zinc.s200),
		'--chart-2': ld(stone.s500, zinc.s400),
		'--chart-3': ld(stone.s400, zinc.s500),
		'--chart-4': ld(stone.s300, zinc.s600),
		'--chart-5': ld(stone.s100, zinc.s700),
		'--chart-background': ld('oklch(0.915 0 0)', 'oklch(0.145 0 0)'),
		'--chart-foreground': ld('oklch(0.474 0 285)', 'oklch(0.45 0 0)'),
		'--chart-foreground-muted': ld(
			'oklch(0.862 0 260)',
			'oklch(0.65 0.01 260)',
		),
		'--chart-line-primary': 'var(--chart-1)',
		'--chart-line-secondary': 'var(--chart-2)',
		'--chart-crosshair': ld(
			'oklch(0.677 0 72.411)',
			'oklch(0.72 0.0158 281.84)',
		),
		'--chart-grid': ld('oklch(0.917 0 0)', 'oklch(0.6 0.0124 243.77 / 0.25)'),
		'--chart-brush-border': 'var(--chart-grid)',
		'--chart-tooltip-background': layer.popover,
		'--chart-tooltip-foreground': colors.foreground,
		'--chart-tooltip-muted': colors.mutedForeground,
		'--chart-indicator-color': ld('oklch(0.21 0.006 285)', 'oklch(1 0 0)'),
		'--chart-indicator-secondary-color': ld(
			'oklch(0.913 0 0)',
			'oklch(0.145 0 0)',
		),
		'--chart-marker-background': ld(
			'oklch(0.833 0 260)',
			'oklch(0.25 0.01 260)',
		),
		'--chart-marker-border': ld('oklch(0.85 0.01 260)', 'oklch(0.4 0.01 260)'),
		'--chart-marker-foreground': ld('oklch(0.3 0.01 260)', 'oklch(0.9 0 0)'),
		'--chart-marker-badge-background': ld('oklch(0 0 0)', 'oklch(1 0 0)'),
		'--chart-marker-badge-foreground': ld('oklch(0.84 0 0)', 'oklch(0.15 0 0)'),
		'--chart-segment-background': ld(
			'oklch(0.756 0 0 / 0.06)',
			'oklch(0.41 0.0127 248.14 / 0.25)',
		),
		'--chart-segment-line': ld('oklch(0.5 0 0 / 0.25)', 'oklch(1 0 0 / 0.25)'),
		'--chart-label': ld('oklch(0.45 0.01 260)', 'oklch(0.75 0.01 260)'),
		'--chart-date-pill-background': ld(
			'oklch(0.21 0.006 285.885)',
			'oklch(0.967 0.001 286.375)',
		),
		'--chart-date-pill-foreground': ld('#fff', 'oklch(0.21 0.006 285.885)'),
		'--legend': ld('oklch(1 0 0)', zinc.s900),
		'--legend-foreground': ld('oklch(0.141 0.005 285.823)', 'oklch(0.985 0 0)'),
		'--legend-muted': ld(
			'oklch(0.967 0.001 286.375)',
			'oklch(0.274 0.006 286.033)',
		),
		'--legend-muted-foreground': ld(
			'oklch(0.552 0.016 285.938)',
			'oklch(0.705 0.015 286.067)',
		),
		'--legend-track': ld(
			'oklch(0.92 0.004 286.32)',
			'oklch(0.274 0.006 286.033)',
		),
		'--chart-scale-01': ld(stone.s50, zinc.s900),
		'--chart-scale-02': ld(stone.s200, zinc.s700),
		'--chart-scale-03': ld(stone.s300, zinc.s500),
		'--chart-scale-04': ld(stone.s400, zinc.s300),
		'--chart-scale-05': ld(stone.s500, zinc.s200),
		'--chart-scale-pattern-color': ld(stone.s100, colors.background),
		// chart.css reads the host's shadcn-style tokens through `--gc-*` aliases whose fallbacks follow `.dark`; Glaze's themes follow `color-scheme`, so they are Glaze's tokens here.
		'--gc-background': colors.background,
		'--gc-foreground': colors.foreground,
		'--gc-muted': colors.muted,
		'--gc-muted-foreground': colors.mutedForeground,
		'--gc-border': colors.border,
		'--gc-popover': layer.popover,
		'--gc-popover-foreground': colors.foreground,
		'--gc-ring': colors.ring,
		// The tooltip surface (`bklitSurfaceStyle` reads these names).
		'--radius-lg': shape.item,
		// The legend rows read `--radius`.
		'--radius': shape.item,
		'--font-sans': font.sans,
	},
})
