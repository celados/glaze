import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import type { NumberFlowFormat } from '../charts/number-flow'

import { NumberFlow } from '../charts/number-flow'
import { chart } from '../stylex/chart'

export type { NumberFlowFormat } from '../charts/number-flow'

export type StatFlowProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children'
> & {
	readonly value: number
	readonly label: string
	/** Defaults to whole numbers in the current locale. */
	readonly formatOptions?: NumberFlowFormat
	readonly prefix?: string
	readonly suffix?: string
}

const defaultFormat: NumberFlowFormat = { maximumFractionDigits: 0 }

/** A labeled statistic whose digits roll when its value changes. */
export function StatFlow(props: StatFlowProps) {
	const theme = chart()
	const host = omit(
		props,
		'value',
		'label',
		'formatOptions',
		'prefix',
		'suffix',
		'class',
	)
	return (
		<div
			{...host}
			class={['gc-stat-flow', theme.class, props.class]}
			data-gc-stat-flow=""
		>
			<span class="gc-stat-value">
				<NumberFlow
					value={props.value}
					format={props.formatOptions ?? defaultFormat}
					prefix={props.prefix}
					suffix={props.suffix}
					willChange
					isolate
					accessible
				/>
			</span>
			<span class="gc-stat-label">{props.label}</span>
		</div>
	)
}
