import { For } from 'solid-js'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import {
	Table,
	TableBody,
	TableCell,
	TableRow,
} from '../../src/components/table'

function Sheet(props: { columns: number }) {
	return (
		<Table style="width: 100%">
			<TableBody>
				<TableRow>
					<For each={Array.from({ length: props.columns }, (_, i) => i)}>
						{(i) => <TableCell style="min-width: 120px">Plan {i}</TableCell>}
					</For>
				</TableRow>
			</TableBody>
		</Table>
	)
}

function Area(props: { name: string; columns: number }) {
	return (
		<ScrollArea>
			<ScrollAreaViewport role="region" aria-label={props.name}>
				<ScrollAreaContent>
					<Sheet columns={props.columns} />
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}

/**
 * Horizontal ScrollAreas around a `width: 100%` table: a narrow one fills the
 * viewport, a wide one scrolls (tests/storybook/scroll-area-fill.spec.ts).
 */
export function ScrollAreaFillProbe() {
	return (
		<div style="width: 600px; display: grid; gap: 24px">
			<Area name="Narrow" columns={2} />
			<Area name="Wide" columns={10} />
		</div>
	)
}
