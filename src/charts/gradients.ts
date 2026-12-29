import type {
	ChartGradient,
	ChartLinearGradient,
	ChartRadialGradient,
} from './resource-types'
// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/gradients.ts at 9bdabac.
// bklit's visx gradients as chart data: a chart's `gradients` prop lists them, the table carries
// them under their role, and they become the definition's `gradients`, so `url(#x)` resolves with
// no DOM <defs>. (The migration read them from carrier children; stops were <stop> children.)
import type { ChildTable } from './table'

import { isNumber, leadingFloat } from './guards'
import { propsFor } from './table'

type Length = string | number

interface GradientOwnProps {
	/** Id of the gradient, referenced as `url(#id)`. */
	readonly id: string
	/**
	 * Color at the start of the gradient.
	 * @default "currentColor"
	 */
	readonly from?: string
	/**
	 * Color at the end of the gradient.
	 * @default "currentColor"
	 */
	readonly to?: string
	/**
	 * Position of the start color, as a fraction (`0.2`) or a percentage (`"20%"`).
	 * @default 0
	 */
	readonly fromOffset?: Length
	/**
	 * Position of the end color, as a fraction or a percentage.
	 * @default 1
	 */
	readonly toOffset?: Length
	/**
	 * Opacity of the start color from 0 to 1.
	 * @default 1
	 */
	readonly fromOpacity?: Length
	/**
	 * Opacity of the end color from 0 to 1.
	 * @default 1
	 */
	readonly toOpacity?: Length
	/** Rotates the gradient direction by this many degrees. */
	readonly rotate?: number | string
	/** An SVG transform string. Only `rotate(angle)` is applied, and it takes precedence over `rotate`. */
	readonly transform?: string
	/** Color stops. When present they replace `from` and `to`. */
	readonly stops?: readonly {
		readonly offset?: Length
		readonly color: string
		readonly opacity?: number
	}[]
}

interface LinearGradientOwnProps extends GradientOwnProps {
	/**
	 * Start x of the gradient vector, as a fraction or a percentage.
	 * @default 0
	 */
	readonly x1?: Length
	/**
	 * Start y of the gradient vector.
	 * @default 0
	 */
	readonly y1?: Length
	/**
	 * End x of the gradient vector.
	 * @default 1
	 */
	readonly x2?: Length
	/**
	 * End y of the gradient vector.
	 * @default 0
	 */
	readonly y2?: Length
	/**
	 * Run the gradient from top to bottom. Ignored when any of `x1`, `y1`, `x2`, `y2` is set to a non-zero value.
	 * @default true
	 */
	readonly vertical?: boolean
}

/**
 * Props of `LinearGradient`: the gradient options below plus any SVG `linearGradient` attribute. Attributes without a chart equivalent are accepted and ignored.
 */
// bklit's visx gradients pass every other SVG attribute through; the carriers accept them and ignore what has no native equivalent.
export type LinearGradientProps = LinearGradientOwnProps

interface RadialGradientOwnProps extends GradientOwnProps {
	/**
	 * Center x of the outer circle, as a fraction or a percentage.
	 * @default 0.5
	 */
	readonly cx?: Length
	/**
	 * Center y of the outer circle.
	 * @default 0.5
	 */
	readonly cy?: Length
	/**
	 * Radius of the outer circle.
	 * @default 0.5
	 */
	readonly r?: Length
	/** Focal point x. The focal point is the center when omitted. */
	readonly fx?: Length
	/** Focal point y. The focal point is the center when omitted. */
	readonly fy?: Length
}

/**
 * Props of `RadialGradient`: the gradient options below plus any SVG `radialGradient` attribute. Attributes without a chart equivalent are accepted and ignored.
 */
export type RadialGradientProps = RadialGradientOwnProps

const PRESET_PREFIX = 'gradientPreset:'

/** Fixed two-stop linear presets, colors copied from @visx/gradient. */
const PRESETS = {
	GradientDarkgreenGreen: ['#184E86', '#57CA85'],
	GradientLightgreenGreen: ['#42E695', '#3BB2B8'],
	GradientOrangeRed: ['#FCE38A', '#F38181'],
	GradientPinkBlue: ['#F02FC2', '#6094EA'],
	GradientPinkRed: ['#F54EA2', '#FF7676'],
	GradientPurpleOrange: ['#7117EA', '#EA6060'],
	GradientPurpleTeal: ['#5B247A', '#1BCEDF'],
	GradientSteelPurple: ['#65799B', '#5E2563'],
	GradientTealBlue: ['#17EAD9', '#6078EA'],
} as const satisfies Record<string, readonly [string, string]>

export type GradientPresetName = keyof typeof PRESETS
type PresetName = GradientPresetName

/** "50%" -> 0.5, "0.25" -> 0.25, 1 -> 1. Undefined/NaN -> fallback. */
function unit(value: Length | undefined, fallback: number): number {
	if (value === undefined) {
		return fallback
	}
	if (isNumber(value)) {
		return Number.isFinite(value) ? value : fallback
	}
	const trimmed = value.trim()
	const parsed = leadingFloat(trimmed)
	if (!Number.isFinite(parsed)) {
		return fallback
	}
	return trimmed.endsWith('%') ? parsed / 100 : parsed
}

interface AuthoredStop {
	offset: number
	color: string
	opacity?: number
}

function stopsOf(
	props: GradientOwnProps,
	defaults?: readonly [string, string],
): ChartGradient['stops'] {
	const authored: AuthoredStop[] = []
	for (const { offset, color, opacity } of props.stops ?? []) {
		const stop: AuthoredStop = { offset: unit(offset, 0), color }
		if (opacity !== undefined) {
			stop.opacity = opacity
		}
		authored.push(stop)
	}
	if (authored.length > 0) {
		return authored
	}
	return [
		{
			offset: unit(props.fromOffset, 0),
			color: props.from ?? defaults?.[0] ?? 'currentColor',
			opacity: unit(props.fromOpacity, 1),
		},
		{
			offset: unit(props.toOffset, 1),
			color: props.to ?? defaults?.[1] ?? 'currentColor',
			opacity: unit(props.toOpacity, 1),
		},
	]
}

/** visx: `transform` overrides `rotate`; only `rotate(a)` maps onto the native gradient vector. */
function rotationOf(props: GradientOwnProps): number {
	const raw =
		props.transform === undefined
			? props.rotate
			: /rotate\(\s*(-?[\d.]+)/u.exec(props.transform)?.[1]
	return raw === undefined ? 0 : Number(raw)
}

function rotateAboutOrigin(
	x: number,
	y: number,
	degrees: number,
): [number, number] {
	const a = (degrees * Math.PI) / 180
	return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
}

function linear(
	props: LinearGradientProps,
	defaults?: readonly [string, string],
): ChartLinearGradient {
	const explicit = [props.x1, props.y1, props.x2, props.y2].some(
		(v) => v !== undefined && v !== 0 && v !== '0',
	)
	const vertical = props.vertical !== false && !explicit
	let x1 = vertical ? 0 : unit(props.x1, 0)
	let y1 = vertical ? 0 : unit(props.y1, 0)
	let x2 = vertical ? 0 : unit(props.x2, 1)
	let y2 = vertical ? 1 : unit(props.y2, 0)
	const degrees = rotationOf(props)
	if (Number.isFinite(degrees) && degrees !== 0) {
		;[x1, y1] = rotateAboutOrigin(x1, y1, degrees)
		;[x2, y2] = rotateAboutOrigin(x2, y2, degrees)
	}
	return {
		id: props.id,
		type: 'linear',
		x1,
		y1,
		x2,
		y2,
		stops: stopsOf(props, defaults),
	}
}

function radial(props: RadialGradientProps): ChartRadialGradient {
	return {
		id: props.id,
		type: 'radial',
		cx: unit(props.cx, 0.5),
		cy: unit(props.cy, 0.5),
		r: unit(props.r, 0.5),
		stops: stopsOf(props),
		...(props.fx === undefined ? {} : { fx: unit(props.fx, 0.5) }),
		...(props.fy === undefined ? {} : { fy: unit(props.fy, 0.5) }),
	}
}

const isPresetName = (name: string): name is PresetName => name in PRESETS

const gradientsOfRole = (table: ChildTable, role: string): ChartGradient[] => {
	if (role === 'linearGradient') {
		return propsFor<LinearGradientProps>(table, role).map((p) => linear(p))
	}
	if (role === 'radialGradient') {
		return propsFor<RadialGradientProps>(table, role).map((p) => radial(p))
	}
	if (role.startsWith(PRESET_PREFIX)) {
		const name = role.slice(PRESET_PREFIX.length)
		const defaults = isPresetName(name) ? PRESETS[name] : undefined
		return propsFor<LinearGradientProps>(table, role).map((p) =>
			linear(p, defaults),
		)
	}
	return []
}

/** Every user-declared gradient in a chart's children, as native definition resources. */
export const userGradients = (table: ChildTable): ChartGradient[] =>
	[...table.keys()].flatMap((role) => gradientsOfRole(table, role))

/** True when a paint is `url(#id)` (resolved against the chart's gradient resources). */
export const isGradientRef = (paint: string | undefined): paint is string =>
	paint?.startsWith('url(#') === true

/** A gradient in a chart's `gradients` prop: a linear or radial gradient, or one of the visx presets. */
export type ChartGradientSpec =
	| ({ readonly type?: 'linear' } & LinearGradientProps)
	| ({ readonly type: 'radial' } & RadialGradientProps)
	| ({
			readonly type: 'preset'
			readonly preset: GradientPresetName
	  } & LinearGradientProps)

/** The table entries of a `gradients` prop. */
export const gradientEntries = (
	specs: readonly ChartGradientSpec[] | undefined,
): (readonly [string, object])[] =>
	(specs ?? []).map(
		(spec) =>
			[
				spec.type === 'radial'
					? 'radialGradient'
					: spec.type === 'preset'
						? `${PRESET_PREFIX}${spec.preset}`
						: 'linearGradient',
				spec,
			] as const,
	)
