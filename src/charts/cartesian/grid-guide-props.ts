// Public chart options, independent of the optional chart engine.
export type GridGuideProps = {
	horizontal?: boolean
	vertical?: boolean
	numTicksRows?: number
	numTicksColumns?: number
	rowTickValues?: number[]
	stroke?: string
	strokeOpacity?: number
	strokeWidth?: number
	strokeDasharray?: string
	highlightRowValues?: number[]
	highlightRowStroke?: string
	highlightRowStrokeOpacity?: number
	highlightRowStrokeWidth?: number
	highlightRowStrokeDasharray?: string
	fadeHorizontal?: boolean
	fadeVertical?: boolean
	hideHorizontalEdgeLines?: boolean
	hideVerticalEdgeLines?: boolean
	yAxisId?: string | number
	loadingStroke?: string
	shimmer?: boolean
	shimmerStroke?: string
}
