// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/loading-sweep-overlays.tsx at 9bdabac.
// The sweep loading style (bklit line.tsx:173-186 / area.tsx:294-355): each sweep series draws its own skeleton silhouette under the shimmer band, over the plot area.
import { createMemo, For, Show } from 'solid-js'

import type { ChartMargin } from '../theme'
import type { ResolvedSeries } from './series'

import { LineLoadingSweep } from '../loading/line-sweep'
import { cssOf } from '../style'

interface LoadingSweepOverlaysProps {
	readonly series: readonly ResolvedSeries[]
	/** The phase is exiting: the silhouette fades out (loading-sweep.tsx:395-409). */
	readonly exiting: boolean
	readonly margin: ChartMargin
	/** The inner plot size the latest draw measured. */
	readonly size: { readonly innerWidth: number; readonly innerHeight: number }
}

const OVERLAY_STYLE = {
	position: 'absolute',
	pointerEvents: 'none',
	overflow: 'visible',
	zIndex: 1,
} as const

export function LoadingSweepOverlays(props: LoadingSweepOverlaysProps) {
	const style = createMemo(() =>
		cssOf({
			...OVERLAY_STYLE,
			left: props.margin.left,
			top: props.margin.top,
		}),
	)
	// Keyed by series id: a re-resolved series keeps its sweep running (React's `key={s.id}`).
	const sweeping = createMemo(() =>
		props.series.filter((s) => s.loading?.style === 'sweep'),
	)
	return (
		<Show
			when={
				sweeping().length > 0 &&
				props.size.innerWidth > 0 &&
				props.size.innerHeight > 0
			}
		>
			<svg
				aria-hidden="true"
				width={props.size.innerWidth}
				height={props.size.innerHeight}
				style={style()}
			>
				<For each={sweeping()} keyed={(s) => s.id}>
					{(s) => (
						<LineLoadingSweep
							curve={s().curve}
							withArea={s().kind === 'area'}
							mode={props.exiting ? 'exit' : (s().loading?.mode ?? 'loop')}
							stroke={s().loading?.stroke}
							strokeOpacity={s().loading?.strokeOpacity}
							strokeWidth={s().strokeWidth}
							innerWidth={props.size.innerWidth}
							innerHeight={props.size.innerHeight}
						/>
					)}
				</For>
			</svg>
		</Show>
	)
}
