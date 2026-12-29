import { createMemo, For, Show } from 'solid-js'

import type { ChildTable } from '../table'
import type { GuideLayer } from './guide-options'
import type { Row } from './series'

import { weekdayDateFmt } from '../format'
import { propsFor } from '../table'
import { bandLabel, bandRangeLabel } from './guide-band-interaction'
import { toDate } from './series'

export function GuideBandTable(props: {
	readonly table: ChildTable
	readonly data: readonly Row[]
	readonly xKey: string
}) {
	const bands = createMemo(() =>
		propsFor<GuideLayer>(props.table, 'guide').flatMap((guide) =>
			guide.kind === 'band' ? [guide.props] : [],
		),
	)
	return (
		<Show when={bands().length > 0}>
			<table class="gc-guide-range-table">
				<caption>Chart ranges</caption>
				<thead>
					<tr>
						<th scope="col">Date</th>
						<For each={bands()}>
							{(band) => <th scope="col">{bandLabel(band)}</th>}
						</For>
					</tr>
				</thead>
				<tbody>
					<For each={props.data}>
						{(row) => {
							const date = () => toDate(row[props.xKey])
							return (
								<tr>
									<th scope="row">
										{Number.isFinite(date().getTime())
											? weekdayDateFmt.format(date())
											: 'Unknown'}
									</th>
									<For each={bands()}>
										{(band) => (
											<td>{bandRangeLabel(band, row) ?? 'Unknown'}</td>
										)}
									</For>
								</tr>
							)
						}}
					</For>
				</tbody>
			</table>
		</Show>
	)
}
