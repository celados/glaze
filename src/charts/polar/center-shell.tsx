// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/polar/center-shell.tsx at 9bdabac.
// Center stat shared by the pie and ring centers: a NumberFlow HTML overlay as in bklit, typeset by the
// shared `.ts-gc-center-stat*` rules in chart.css (same pattern as gauge/label.tsx). `PieCenterShell`, the standalone stat, is ported with the chart that uses it.
import type { JSX } from '@solidjs/web'

import { createMemo, createSignal, onSettled, Show } from 'solid-js'

import type { NumberFlowFormat } from '../number-flow'

import { NumberFlow } from '../number-flow'
import { cssOf } from '../style'
import { joinClasses } from '../table'

/** Number formatting options for a centre value, a subset of `Intl.NumberFormat` options. */
export interface CenterStatFormat {
	/** `"standard"` or `"compact"` (1.2K). */
	readonly notation?: 'standard' | 'compact'
	/** `"short"` or `"long"` compact form; used with `notation: "compact"`. */
	readonly compactDisplay?: 'short' | 'long'
	/** Minimum number of fraction digits. */
	readonly minimumFractionDigits?: number
	/** Maximum number of fraction digits. */
	readonly maximumFractionDigits?: number
	/** Minimum number of integer digits. */
	readonly minimumIntegerDigits?: number
	/** Minimum number of significant digits. */
	readonly minimumSignificantDigits?: number
	/** Maximum number of significant digits. */
	readonly maximumSignificantDigits?: number
	/** `"decimal"`, `"percent"` or `"currency"`. */
	readonly style?: 'decimal' | 'percent' | 'currency'
	/** ISO 4217 currency code, for example `"USD"`; used with `style: "currency"`. */
	readonly currency?: string
	/** How the currency is shown: symbol, code, name and so on. */
	readonly currencyDisplay?: Intl.NumberFormatOptions['currencyDisplay']
	/** Unit identifier, for example `"kilometer"`. */
	readonly unit?: string
	/** `"short"`, `"long"` or `"narrow"` unit form. */
	readonly unitDisplay?: 'short' | 'long' | 'narrow'
}

const defaultCenterStatFormat: CenterStatFormat = {
	maximumFractionDigits: 0,
	notation: 'standard',
}
const CONTAINER_CLASS = 'ts-gc-center-stat'
const VALUE_CLASS = 'ts-gc-center-stat-value'
const LABEL_CLASS = 'ts-gc-center-stat-label'
/** Inset subtracted from the inner diameter so the stat box clears the arc edge. */
const CENTER_STAT_BOX_INSET_PX = 16

/** Rolls the value in from 0 on mount (NumberFlow tween), as bklit's centers do. Only the first value is deferred, so a later hover change is a single commit. */
const useFlowValue = (value: () => number, intro: boolean): (() => number) => {
	const [introDone, setIntroDone] = createSignal(!intro)
	// The post-mount flip is the roll-in itself: NumberFlow tweens from 0 to the value once it is set.
	onSettled(() => {
		setIntroDone(true)
	})
	return () => (introDone() ? value() : 0)
}

/** Values passed to a center's `render` function. */
export interface CenterRenderProps<Data> {
	/** Value of the hovered item. */
	readonly value: number
	/** Label of the hovered item. */
	readonly label: string
	/** Always `true` when the function is called. */
	readonly isHovered: boolean
	/** The data item that is hovered. */
	readonly data: Data
}

interface CenterShellProps<Data> {
	readonly value: number
	readonly label: string
	readonly centerSize: number
	readonly hoveredData?: Data | null
	readonly intro?: boolean
	readonly formatOptions?: CenterStatFormat
	readonly prefix?: string
	readonly suffix?: string
	readonly class?: string
	readonly valueClass?: string
	readonly labelClass?: string
	readonly render?: (props: CenterRenderProps<Data>) => JSX.Element
}

/** Centered flex box: default stat stacks value over label; custom hovered content lays out in a row. */
function CenterShell<Data>(props: CenterShellProps<Data>) {
	const flow = useFlowValue(() => props.value, props.intro ?? false)
	const hovered = () =>
		props.render !== undefined &&
		props.hoveredData !== null &&
		props.hoveredData !== undefined
			? props.hoveredData
			: undefined
	const style = createMemo(() => {
		const box = {
			alignItems: 'center',
			display: 'flex',
			height: props.centerSize,
			justifyContent: 'center',
			width: props.centerSize,
		}
		return cssOf(
			hovered() === undefined
				? { ...box, flexDirection: 'column', textAlign: 'center' }
				: box,
		)
	})
	return (
		<div
			class={props.class ?? CONTAINER_CLASS}
			data-slot="center-stat"
			style={style()}
		>
			<Show
				when={hovered()}
				fallback={
					<>
						<span class={props.valueClass ?? VALUE_CLASS}>
							<NumberFlow
								format={
									(props.formatOptions ??
										defaultCenterStatFormat) as NumberFlowFormat
								}
								isolate
								prefix={props.prefix}
								suffix={props.suffix}
								value={flow()}
								willChange
							/>
						</span>
						<span class={props.labelClass ?? LABEL_CLASS}>{props.label}</span>
					</>
				}
			>
				{(data) =>
					props.render?.({
						data: data(),
						isHovered: true,
						label: props.label,
						value: props.value,
					})
				}
			</Show>
		</div>
	)
}

interface PolarCenterProps<
	Data extends { readonly label: string; readonly value: number },
> {
	readonly hoveredData: Data | undefined
	readonly totalValue: number
	readonly innerRadius: number
	readonly defaultLabel?: string
	readonly formatOptions?: CenterStatFormat
	readonly render?: (props: CenterRenderProps<Data>) => JSX.Element
	readonly class?: string
	readonly valueClass?: string
	readonly labelClass?: string
	readonly prefix?: string
	readonly suffix?: string
}

/** Stat for the hovered datum (or the total) in a box sized to the inner radius. */
export function PolarCenter<
	Data extends { readonly label: string; readonly value: number },
>(props: PolarCenterProps<Data>) {
	return (
		<CenterShell<Data>
			centerSize={props.innerRadius * 2 - CENTER_STAT_BOX_INSET_PX}
			class={joinClasses(CONTAINER_CLASS, props.class)}
			formatOptions={props.formatOptions ?? defaultCenterStatFormat}
			hoveredData={props.hoveredData}
			label={
				props.hoveredData
					? props.hoveredData.label
					: (props.defaultLabel ?? 'Total')
			}
			labelClass={props.labelClass}
			prefix={props.prefix}
			render={props.render}
			suffix={props.suffix}
			value={props.hoveredData ? props.hoveredData.value : props.totalValue}
			valueClass={props.valueClass}
		/>
	)
}
