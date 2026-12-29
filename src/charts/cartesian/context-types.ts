// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/chart-context.tsx at 9bdabac (its plain declarations).

/** Semantic `--chart-*` CSS variable map for styling custom charts and overlays. */
export const chartCssVars = {
	background: 'var(--chart-background)',
	foreground: 'var(--chart-foreground)',
	foregroundMuted: 'var(--chart-foreground-muted)',
	label: 'var(--chart-label)',
	linePrimary: 'var(--chart-line-primary)',
	lineSecondary: 'var(--chart-line-secondary)',
	crosshair: 'var(--chart-crosshair)',
	grid: 'var(--chart-grid)',
	indicatorColor: 'var(--chart-indicator-color)',
	indicatorSecondaryColor: 'var(--chart-indicator-secondary-color)',
	markerBackground: 'var(--chart-marker-background)',
	markerBorder: 'var(--chart-marker-border)',
	markerForeground: 'var(--chart-marker-foreground)',
	badgeBackground: 'var(--chart-marker-badge-background)',
	badgeForeground: 'var(--chart-marker-badge-foreground)',
	segmentBackground: 'var(--chart-segment-background)',
	segmentLine: 'var(--chart-segment-line)',
	brushBorder: 'var(--chart-brush-border)',
	tooltipBackground: 'var(--chart-tooltip-background)',
}

/** A line series as registered with the chart. */
export interface ChartLineConfig {
	/** Key of the series in the chart data. */
	dataKey: string
	/** Stroke color of the line. */
	stroke: string
	/** Stroke width of the line in px. */
	strokeWidth: number
	/**
	 * Id of the y-scale group the line uses.
	 * @default "left"
	 */
	yAxisId?: string | number
}

/** A `ReferenceArea` band as the axes see it. */
export interface ReferenceAreaConfig {
	/** Id of the y-scale group the band refers to. */
	yAxisId: string
	/** Lower y data bound of the band. */
	y1?: number
	/** Upper y data bound of the band. */
	y2?: number
	/** Color for y-axis labels inside the band. */
	axisLabelColor?: string
}

export interface TooltipData {
	/** The data point being hovered */
	point: Record<string, unknown>
	/** Index in the data array */
	index: number
	/** X position in pixels (relative to chart area) */
	x: number
	/** Y positions for each line, keyed by dataKey */
	yPositions: Record<string, number>
	/** X positions for each series (for grouped bars), keyed by dataKey */
	xPositions?: Record<string, number>
}

/** Hover state from `useChartHover()`. It changes whenever the focused row changes. */
