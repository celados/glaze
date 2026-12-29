import * as Sdk from '@ui-sdk/solid/meter'
import { omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { MeterStyleOptions } from '../stylex/meter'

import { withStyleX } from '../stylex/compose'
import { meterStyle } from '../stylex/meter'

// Meter on UI SDK's Meter (docs/ui-sdk-migration/components/meter.md). UI SDK
// owns the reading, the range, the `meter` role with its name and value text,
// the formatted value and `--meter-value`. Glaze draws Progress's capsule and
// the label row. Built from public layers only: `primitives/meter` and
// `stylex/meter`.

export type {
	MeterLabelDetails,
	MeterState,
	MeterValueState,
	NumberFormat,
} from '@ui-sdk/solid/meter'

type Styled = {
	/**
	 * StyleX overrides for the part, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

type MeterOwn = Styled & {
	/** Pins the meter to one density step; omitted, it follows the size theme. */
	size?: MeterStyleOptions['size']
	/**
	 * The fill's accent: a status (`'danger'`, `'success'`, `'warning'`,
	 * `'info'`), `'gray'` (ink) or an imported brand bundle. Omitted, it follows
	 * the region's brand. See `Color`.
	 */
	color?: MeterStyleOptions['color']
	/** Radix's high contrast: step 12 for the fill. */
	highContrast?: boolean
}

/**
 * UI SDK's `Meter` props verbatim (docs: `@ui-sdk/solid`
 * `components/meter.md`): `value`, `min`, `max`, `format`, `locale`,
 * `getValueLabel`, `render`, `children` (the parts), and the root `<div>`'s
 * attributes and handlers. Glaze adds its look.
 */
export type MeterProps = Omit<
	ComponentProps<typeof Sdk.Meter>,
	keyof MeterOwn
> &
	MeterOwn

/**
 * A measurement within a known range (storage used, a quota) on UI SDK's Meter,
 * the `meter` role: the label and value on one row, Progress's capsule under
 * them, its fill sliding on the `moderate` spring as the reading changes. Name
 * it with `MeterLabel` or `aria-label`.
 */
export function Meter(props: MeterProps) {
	return (
		<Sdk.Meter
			{...omit(
				props,
				'size',
				'color',
				'highContrast',
				'styles',
				'class',
				'style',
			)}
			{...withStyleX(
				() =>
					meterStyle({
						size: props.size,
						color: props.color,
						highContrast: props.highContrast,
					}).root(props.styles),
				props,
			)}
		/>
	)
}

/** UI SDK's `MeterLabel` props verbatim; its children are the label text. */
export type MeterLabelProps = Omit<
	ComponentProps<typeof Sdk.MeterLabel>,
	keyof Styled
> &
	Styled

/** The visible name of the meter (the root's `aria-labelledby`). */
export function MeterLabel(props: MeterLabelProps) {
	return (
		<Sdk.MeterLabel
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => meterStyle().label(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `MeterValue` props verbatim: without children it shows the formatted
 * value (the root's `format` and `locale`); hidden from screen readers, which
 * read the root's value.
 */
export type MeterValueProps = Omit<
	ComponentProps<typeof Sdk.MeterValue>,
	keyof Styled
> &
	Styled

/** The formatted reading, muted and tabular, at the end of the label row. */
export function MeterValue(props: MeterValueProps) {
	return (
		<Sdk.MeterValue
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => meterStyle().value(props.styles), props)}
		/>
	)
}

/** UI SDK's `MeterTrack` props verbatim; its child is `MeterIndicator`. */
export type MeterTrackProps = Omit<
	ComponentProps<typeof Sdk.MeterTrack>,
	keyof Styled
> &
	Styled

/** The capsule: 6px, the ink at 15%, across the meter. */
export function MeterTrack(props: MeterTrackProps) {
	return (
		<Sdk.MeterTrack
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => meterStyle().track(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `MeterIndicator` props verbatim but `children`: the fill has no
 * content.
 */
export type MeterIndicatorProps = Omit<
	ComponentProps<typeof Sdk.MeterIndicator>,
	keyof Styled | 'children'
> &
	Styled

/**
 * The fill: a full-size pill slid in from the start (never scaled) on the
 * `moderate` spring; reduced motion moves it at once.
 */
export function MeterIndicator(props: MeterIndicatorProps) {
	return (
		<Sdk.MeterIndicator
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => meterStyle().indicator(props.styles), props)}
		/>
	)
}
