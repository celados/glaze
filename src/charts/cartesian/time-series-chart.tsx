import type { JSX } from '@solidjs/web'

// The time-series chart shell (AreaChart, LineChart): the migration's area-chart.tsx / line-chart.tsx shell over CartesianShell,
// with `revealSignature` remounting the chart (React's `key`) and `onPhaseChange` reporting the status.
import { createEffect, createMemo, Show } from 'solid-js'

import type { ChildTable } from '../table'
import type { CartesianChartState } from './cartesian-chart'
import type { Row } from './series'
import type { TimeSeriesChartProps } from './time-series-props'

import { CartesianShell } from './cartesian-chart'

/** Props of the `TimeSeriesShell` kit shell (adds `table`, `kindLabel`, and optional `overlay`). */
export interface TimeSeriesShellProps extends TimeSeriesChartProps {
	readonly table: ChildTable
	readonly kindLabel: string
	/** Custom overlay rendered inside the chart host with live accessors for scales, selection and focus.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: CartesianChartState) => JSX.Element
}

export function TimeSeriesShell(props: TimeSeriesShellProps) {
	createEffect(
		() => (props.status ?? 'ready') === 'loading',
		(loading) => {
			props.onPhaseChange?.(loading ? 'loading' : 'ready')
		},
	)
	const loading = () => props.status === 'loading'
	const signature = createMemo(() => props.revealSignature ?? '')
	return (
		<Show
			when={signature()}
			keyed
			fallback={<Inner {...props} loading={loading()} />}
		>
			{(_) => <Inner {...props} loading={loading()} />}
		</Show>
	)
}

function Inner(
	props: TimeSeriesShellProps & {
		readonly loading: boolean
	},
) {
	return (
		<CartesianShell
			data={props.data as readonly Row[]}
			table={props.table}
			xDataKey={props.xDataKey}
			status={props.status}
			animationDuration={props.animationDuration}
			margin={props.margin}
			aspectRatio={props.aspectRatio}
			class={props.class}
			style={props.style}
			xDomain={props.xDomain}
			xDomainSlotCount={props.xDomainSlotCount}
			yDomainTween={props.yDomainTween}
			loadingLabel={props.loadingLabel}
			onFocusChange={props.onFocusChange}
			legendHover={props.legendHover}
			overlay={props.overlay}
			ariaLabel={
				props.loading ? 'Loading chart' : (props.ariaLabel ?? props.kindLabel)
			}
			ariaDescription={props.ariaDescription}
			defaultAriaLabel={props.loading ? 'Loading chart' : props.kindLabel}
		/>
	)
}
