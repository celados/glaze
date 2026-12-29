// Ported from bklit-tanstack-charts (MIT) migrated/charts/gauge/label.tsx at 9bdabac.
// Lean gauge label pieces. A NumberFlow value is an HTML overlay by design (bklit uses NumberFlow too);
// typography comes from the shared `.ts-gc-center-stat*` rules in chart.css, sizing is CSS-only.
import type { JSX } from '@solidjs/web'

import { createSignal, onSettled, Show } from 'solid-js'

import type { NumberFlowFormat } from '../number-flow'

import { NumberFlow } from '../number-flow'
import { cssOf } from '../style'

/** Side of a linear gauge's track where the label sits. */
export type GaugeLabelPlacement = 'top' | 'bottom' | 'left' | 'right'

/** Alignment of a linear gauge's label across the track. */
export type GaugeLabelAlign = 'start' | 'center' | 'end'

/** Number formatting options for a gauge's centre value, a subset of `Intl.NumberFormat` options. */
export interface GaugeStatFormat {
	/** `"standard"` or `"compact"` (1.2K). */
	notation?: 'standard' | 'compact'
	/** `"short"` or `"long"` compact form; used with `notation: "compact"`. */
	compactDisplay?: 'short' | 'long'
	/** Minimum number of fraction digits. */
	minimumFractionDigits?: number
	/** Maximum number of fraction digits. */
	maximumFractionDigits?: number
	/** Minimum number of integer digits. */
	minimumIntegerDigits?: number
	/** Minimum number of significant digits. */
	minimumSignificantDigits?: number
	/** Maximum number of significant digits. */
	maximumSignificantDigits?: number
	/** `"decimal"`, `"percent"` or `"currency"`. */
	style?: 'decimal' | 'percent' | 'currency'
	/** ISO 4217 currency code, for example `"USD"`; used with `style: "currency"`. */
	currency?: string
	/** How the currency is shown: symbol, code, name and so on. */
	currencyDisplay?: Intl.NumberFormatOptions['currencyDisplay']
	/** Unit identifier, for example `"kilometer"`. */
	unit?: string
	/** `"short"`, `"long"` or `"narrow"` unit form. */
	unitDisplay?: 'short' | 'long' | 'narrow'
}

export const defaultGaugeStatFormat: GaugeStatFormat = {
	maximumFractionDigits: 0,
	notation: 'standard',
}

interface StatProps {
	readonly value: number
	readonly label: string
	readonly prefix?: string
	readonly suffix?: string
	readonly format?: GaugeStatFormat
	readonly valueClass: string
	readonly labelClass: string
	/** Roll in from 0 on mount (NumberFlow tween), as bklit's arc centre does. */
	readonly intro?: boolean
}

/** bklit's arc centre (PieCenterShell) paints 0, then swaps in the real value two frames later so NumberFlow rolls 0 -> value (pie-center-shell.tsx:59-61, nested requestAnimationFrame).
 * Only that first swap is deferred; later value changes pass straight through. */
const useIntroValue = (value: () => number, intro: boolean): (() => number) => {
	const [introDone, setIntroDone] = createSignal(!intro)
	onSettled(() => {
		if (!intro) {
			return undefined
		}
		let inner = 0
		// Two frames, as pie-center-shell.tsx:59-60.
		const outer = requestAnimationFrame(() => {
			inner = requestAnimationFrame(() => {
				setIntroDone(true)
			})
		})
		return (): void => {
			cancelAnimationFrame(outer)
			cancelAnimationFrame(inner)
		}
	})
	return () => (introDone() ? value() : 0)
}

function Stat(props: StatProps) {
	const flow = useIntroValue(() => props.value, props.intro ?? false)
	return (
		<>
			<span class={props.valueClass}>
				<NumberFlow
					format={(props.format ?? defaultGaugeStatFormat) as NumberFlowFormat}
					isolate
					prefix={props.prefix}
					suffix={props.suffix}
					value={flow()}
					willChange
				/>
			</span>
			<span class={props.labelClass}>{props.label}</span>
		</>
	)
}

const CENTER_OUTER_STYLE = cssOf({
	alignItems: 'center',
	display: 'flex',
	inset: 0,
	justifyContent: 'center',
	paddingTop: '8cqh',
	pointerEvents: 'none',
	position: 'absolute',
})
const CENTER_INNER_STYLE = cssOf({
	alignItems: 'center',
	display: 'flex',
	flexDirection: 'column',
	height: 'max(88px, calc(40cqh - 16px))',
	justifyContent: 'center',
	textAlign: 'center',
	width: 'max(88px, calc(40cqh - 16px))',
})

type StatBoxProps = Omit<StatProps, 'valueClass' | 'labelClass' | 'intro'>

/** Arc centre: a square box tracking max(40% of the gauge size - 16px, 88px), sized with container query units. */
export function GaugeCenter(props: StatBoxProps) {
	return (
		<div style={CENTER_OUTER_STYLE}>
			<div class="ts-gc-center-stat" style={CENTER_INNER_STYLE}>
				<Stat
					format={props.format}
					intro
					label={props.label}
					labelClass="ts-gc-center-stat-label"
					prefix={props.prefix}
					suffix={props.suffix}
					value={props.value}
					valueClass="ts-gc-center-stat-value ts-gc-gauge-arc-value"
				/>
			</div>
		</div>
	)
}

const ALIGN_ITEMS = {
	center: 'center',
	end: 'flex-end',
	start: 'flex-start',
} as const
const TEXT_ALIGN = { center: 'center', end: 'right', start: 'left' } as const

const perAlign = (
	style: (align: GaugeLabelAlign) => Record<string, string | number>,
): Readonly<Record<GaugeLabelAlign, Record<string, string>>> => ({
	center: cssOf(style('center')),
	end: cssOf(style('end')),
	start: cssOf(style('start')),
})

const STAT_STYLES = perAlign((align) => ({
	alignItems: ALIGN_ITEMS[align],
	display: 'flex',
	flexDirection: 'column',
	minWidth: 0,
	textAlign: TEXT_ALIGN[align],
}))

/** Linear label stack (plain inherited typography). */
function GaugeLabelStat(
	props: StatBoxProps & { readonly align: GaugeLabelAlign },
) {
	return (
		<div class="ts-gc-center-stat" style={STAT_STYLES[props.align]}>
			<Stat
				format={props.format}
				label={props.label}
				labelClass="ts-gc-gauge-linear-stat-label"
				prefix={props.prefix}
				suffix={props.suffix}
				value={props.value}
				valueClass="ts-gc-gauge-linear-stat-value"
			/>
		</div>
	)
}

const FILL = cssOf({ minWidth: 0, width: '100%' })
const TRACK_FILL = cssOf({ flex: '1 1 0%', minWidth: 0 })
const LABEL_SHRINK = cssOf({ flexShrink: 0 })
const COLUMN_STYLES = perAlign((align) => ({
	alignItems: ALIGN_ITEMS[align],
	display: 'flex',
	flexDirection: 'column',
	gap: '0.75rem',
	minWidth: 0,
	width: '100%',
}))
const ROW_STYLES = perAlign((align) => ({
	alignItems: ALIGN_ITEMS[align],
	display: 'flex',
	flexDirection: 'row',
	gap: '0.75rem',
	minWidth: 0,
	width: '100%',
}))
const LABEL_SELF_STYLES = perAlign((align) => ({
	alignSelf: ALIGN_ITEMS[align],
}))

interface LabelLayoutProps extends Omit<StatBoxProps, 'value'> {
	readonly placement: GaugeLabelPlacement
	readonly align: GaugeLabelAlign
	/** The stat's value; the label is omitted while it is undefined. */
	readonly value: number | undefined
	readonly children: JSX.Element
}

/** Four-placement, three-alignment label layout around the track. */
export function GaugeLabelLayout(props: LabelLayoutProps) {
	const vertical = () =>
		props.placement === 'top' || props.placement === 'bottom'
	const labelFirst = () =>
		props.placement === 'top' || props.placement === 'left'
	const label = () => (
		<div style={vertical() ? LABEL_SELF_STYLES[props.align] : LABEL_SHRINK}>
			<GaugeLabelStat
				align={props.align}
				format={props.format}
				label={props.label}
				prefix={props.prefix}
				suffix={props.suffix}
				value={props.value ?? 0}
			/>
		</div>
	)
	return (
		<Show
			when={props.value !== undefined}
			fallback={<div style={FILL}>{props.children}</div>}
		>
			<div
				style={
					vertical() ? COLUMN_STYLES[props.align] : ROW_STYLES[props.align]
				}
			>
				<Show when={labelFirst()}>{label()}</Show>
				<div style={vertical() ? FILL : TRACK_FILL}>{props.children}</div>
				<Show when={!labelFirst()}>{label()}</Show>
			</div>
		</Show>
	)
}
