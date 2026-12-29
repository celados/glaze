// Ported from Poggen/fluid-effect-ui (MIT) at faa9e205.
export type GuidePattern =
	| 'none'
	| 'vertical'
	| 'vertical-dense'
	| 'horizontal'
	| 'horizontal-dense'
	| 'diagonal-up'
	| 'diagonal-up-sparse'
	| 'diagonal-down'
	| 'diagonal-down-sparse'
	| 'grid'
	| 'vertical-dashed'
	| 'horizontal-dashed'
	| 'horizontal-dashed-dense'
	| 'grid-dashed'
	| 'grid-dotted'
	| 'dots'
	| 'dots-sparse'
	| 'diagonal-dots-up'
	| 'diagonal-dots-up-sparse'
	| 'diagonal-dots-down'
	| 'diagonal-dots-down-sparse'
	| 'circles-dense'
	| 'circles'
	| 'circles-sparse'
	| 'blocks'
	| 'checkerboard-xs'
	| 'checkerboard-sm'
	| 'checkerboard'
	| 'checkerboard-lg'
	| 'checkerboard-inset'
	| 'diagonal'
	| 'cross'
	| 'accent'

type GuideFade =
	| boolean
	| 'left'
	| 'right'
	| {
			readonly top?: boolean
			readonly right?: boolean
			readonly bottom?: boolean
			readonly left?: boolean
	  }

export interface BandStroke {
	readonly stroke?: string
	readonly strokeWidth?: number
	readonly strokeDasharray?: string
	readonly strokeOpacity?: number
}

export interface Band {
	readonly upperKey: string
	readonly lowerKey: string
	readonly yAxisId?: string | number
	readonly label?: string
	readonly showInTooltip?: boolean
	readonly curve?: 'natural' | 'linear' | 'monotone'
	readonly fill?: string
	readonly fillType?: 'solid' | 'gradient' | 'pattern'
	readonly fillOpacity?: number
	readonly negativeFill?: string
	readonly gradientToOpacity?: number
	readonly pattern?: GuidePattern
	readonly patternScale?: number
	readonly patternStrokeWidth?: number
	readonly patternColor?: string
	readonly patternOpacity?: number
	readonly stroke?: string
	readonly strokeWidth?: number
	readonly strokeDasharray?: string
	readonly strokeOpacity?: number
	readonly upperStroke?: false | BandStroke
	readonly lowerStroke?: false | BandStroke
	readonly fadeEdges?: GuideFade
	readonly fadeSize?: number
	readonly class?: string
}

export interface Weekends {
	readonly weekendDays?: readonly number[]
	readonly fillType?: 'pattern' | 'solid'
	readonly fill?: string
	readonly fillOpacity?: number
	readonly pattern?: GuidePattern
	readonly patternScale?: number
	readonly patternStrokeWidth?: number
	readonly align?: 'auto' | 'calendar' | 'centered'
	readonly utc?: boolean
	readonly minDayWidth?: number
	readonly dateKey?: string
	readonly class?: string
}

export interface Deadline {
	readonly date: number
	readonly endDate?: number
	readonly color?: string
	readonly fillType?: 'pattern' | 'gradient' | 'solid' | 'none'
	readonly fillOpacity?: number
	readonly gradientToOpacity?: number
	readonly pattern?: GuidePattern
	readonly patternScale?: number
	readonly patternStrokeWidth?: number
	readonly fade?: boolean
	readonly fadeLength?: number
	readonly showLine?: boolean
	readonly stroke?: string
	readonly strokeWidth?: number
	readonly strokeDasharray?: string
	readonly strokeOpacity?: number
	readonly label?: string
	readonly labelPosition?: 'top' | 'bottom'
	readonly labelColor?: string
	readonly dateKey?: string
	readonly class?: string
}

export interface TrendLine {
	readonly dataKey: string
	readonly stroke?: string
	readonly strokeWidth?: number
	readonly strokeStyle?: 'solid' | 'dashed' | 'gradient'
	readonly strokeDasharray?: string
	readonly gradientStart?: string
	readonly gradientEnd?: string
	readonly fadeEdges?: boolean | 'left' | 'right'
	readonly fadeEdgesLength?: number
	readonly opacity?: number
	readonly yAxisId?: string | number
	readonly animate?: boolean
	readonly class?: string
}

export type GuideLayer =
	| { readonly kind: 'band'; readonly props: Band }
	| { readonly kind: 'weekends'; readonly props: Weekends }
	| { readonly kind: 'deadline'; readonly props: Deadline }
	| { readonly kind: 'trendLine'; readonly props: TrendLine }
