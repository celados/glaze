// Renderer-neutral resource shapes shared by the public kit and chart engines.
// Structurally matches the TanStack ChartTheme / ChartGradient contract without
// making optional engine types a dependency of theme and gradient consumers.
export type ChartTheme = {
	foreground: string
	muted: string
	grid: string
	background: string
	palette: readonly string[]
	focusRing?:
		| boolean
		| {
				radius?: number
				fill?: string
				stroke?: string
				strokeWidth?: number
		  }
}

type ChartGradientBase = {
	id: string
	stops: readonly { offset: number; color: string; opacity?: number }[]
}
export type ChartLinearGradient = ChartGradientBase & {
	type?: 'linear'
	x1?: number
	y1?: number
	x2?: number
	y2?: number
	cx?: never
	cy?: never
	r?: never
	fx?: never
	fy?: never
}
export type ChartRadialGradient = ChartGradientBase & {
	type: 'radial'
	cx?: number
	cy?: number
	r?: number
	fx?: number
	fy?: number
	x1?: never
	y1?: never
	x2?: never
	y2?: never
}
export type ChartGradient = ChartLinearGradient | ChartRadialGradient
