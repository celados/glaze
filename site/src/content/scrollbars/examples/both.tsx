import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaCorner,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@celados/glaze/table'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	area: { width: '100%', height: 320 },
	table: { width: 'max-content' },
	name: { whiteSpace: 'nowrap' },
	cell: {
		whiteSpace: 'nowrap',
		textAlign: 'end',
		fontVariantNumeric: 'tabular-nums',
	},
})

const months = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
]
const cities = [
	'Amsterdam',
	'Berlin',
	'Copenhagen',
	'Dublin',
	'Helsinki',
	'Lisbon',
	'London',
	'Madrid',
	'Oslo',
	'Paris',
	'Prague',
	'Stockholm',
	'Vienna',
	'Warsaw',
	'Zurich',
]

// A fixed fake metric, so every render matches the server's.
const metric = (row: number, col: number) =>
	(((row + 3) * (col + 7) * 37) % 900) + 100

export default function ScrollbarsBoth() {
	return (
		<ScrollArea styles={s.area}>
			<ScrollAreaViewport role="region" aria-label="Visits by city">
				<ScrollAreaContent>
					<Table styles={s.table}>
						<TableHeader>
							<TableRow>
								<TableHead styles={s.name}>City</TableHead>
								<For each={months}>
									{(month) => <TableHead styles={s.cell}>{month}</TableHead>}
								</For>
							</TableRow>
						</TableHeader>
						<TableBody>
							<For each={cities}>
								{(city, row) => (
									<TableRow index={row()}>
										<TableCell styles={s.name}>{city}</TableCell>
										<For each={months}>
											{(_, col) => (
												<TableCell styles={s.cell}>
													{metric(row(), col())}
												</TableCell>
											)}
										</For>
									</TableRow>
								)}
							</For>
						</TableBody>
					</Table>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
			<ScrollAreaScrollbar orientation="horizontal" />
			<ScrollAreaCorner />
		</ScrollArea>
	)
}
