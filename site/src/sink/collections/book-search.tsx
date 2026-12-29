import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import { Field, FieldLabel } from '@celados/glaze/field'
import { IconSearch } from '@celados/glaze/icons'
import { autocompleteStyle } from '@celados/glaze/stylex/autocomplete'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useAsyncOptions } from '@ui-sdk/solid/async-options'
import {
	AutocompleteItem,
	AutocompleteStatus,
} from '@ui-sdk/solid/autocomplete'
import { createSignal, For } from 'solid-js'

import { Cover, text } from './shared'

type Book = {
	value: string
	label: string
	author: string
	year: number
	hue: number
}

const catalog: Book[] = (
	[
		['The Quiet Engine', 'Rhea Castellan', 2019, 210],
		['Salt & Saffron', 'Omar Haddad', 2021, 35],
		['A Field Guide to Leaving', 'Bea Lindgren', 2017, 150],
		['The Clockmaker’s Garden', 'Eamon Pryce', 2023, 95],
		['Moth Season', 'Ines Tal', 2020, 300],
		['Lowland Psalms', 'Kofi Mensah', 2015, 60],
		['The Ninth Lantern', 'Clara Whitlock', 2022, 15],
		['Every River Ends', 'Arjun Mehta', 2018, 190],
		['Quarry Light', 'Sunniva Berg', 2024, 120],
		['The Understudy', 'Paloma Reyes', 2016, 340],
		['Small Gods of August', 'Theo Nakashima', 2021, 50],
		['The Weight of Feathers', 'Mae Abernathy', 2014, 260],
		['Station Eleven Minutes', 'Joss Kerrigan', 2023, 230],
		['House of Echoing Tiles', 'Leila Farahani', 2019, 175],
		['Glasswing', 'Ronan Voss', 2020, 280],
		['The Orchard Keeper’s Wife', 'Hedda Strand', 2012, 80],
	] as const
).map(([label, author, year, hue]) => ({
	value: label.toLowerCase().replace(/\W+/g, '-'),
	label,
	author,
	year,
	hue,
}))

/** A catalog that answers after a pause; a newer query aborts the older one. */
function searchCatalog(query: string, { signal }: { signal: AbortSignal }) {
	return new Promise<Book[]>((resolve, reject) => {
		const timer = setTimeout(() => {
			const needle = query.trim().toLowerCase()
			resolve(
				catalog
					.filter(
						(book) =>
							!needle ||
							`${book.label} ${book.author}`.toLowerCase().includes(needle),
					)
					.slice(0, 6),
			)
		}, 450)
		signal.addEventListener('abort', () => {
			clearTimeout(timer)
			reject(signal.reason)
		})
	})
}

const s = stylex.create({
	search: {
		display: 'flex',
		flexDirection: 'column',
		gap: 14,
		width: '100%',
		maxWidth: 270,
		minWidth: 0,
	},
	item: {
		display: 'grid',
		gridTemplateColumns: '22px minmax(0, 1fr) auto',
		alignItems: 'center',
		gap: 8,
	},
	author: { maxWidth: 96 },
	card: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		padding: 10,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
})

/** Results load as you type. */
export default function BookSearch() {
	const look = autocompleteStyle()
	const books = useAsyncOptions(searchCatalog, {
		debounce: 250,
		immediate: true,
	})
	const [chosen, setChosen] = createSignal<Book>(catalog[0])
	return (
		<div {...stylex.props(s.search)}>
			<Field>
				<FieldLabel>Find a book</FieldLabel>
				<Autocomplete
					items={books.items}
					filter={false}
					status={books.status}
					onValueChange={(value, details) => {
						books.setQuery(value)
						const match = catalog.find((book) => book.label === value)
						if (match && details.reason === 'item-press') setChosen(match)
					}}
				>
					<AutocompleteInput icon={IconSearch} placeholder="Title or author" />
					<AutocompleteStatus {...stylex.props(text.visuallyHidden)}>
						{(state) =>
							state.status === 'error'
								? 'Couldn’t reach the catalog.'
								: state.loading
									? 'Searching…'
									: `${state.count} ${state.count === 1 ? 'book' : 'books'}`
						}
					</AutocompleteStatus>
					<AutocompleteContent emptyText="No books match.">
						{(state) => (
							<For each={state.items as Book[]}>
								{(book) => (
									<AutocompleteItem
										value={book.label}
										label={book.label}
										{...look.item(s.item)}
									>
										<Cover hue={book.hue} size={22} />
										<span {...stylex.props(text.ellipsis)}>{book.label}</span>
										<span {...stylex.props(text.sub, s.author)}>
											{book.author}
										</span>
									</AutocompleteItem>
								)}
							</For>
						)}
					</AutocompleteContent>
				</Autocomplete>
			</Field>
			<div {...stylex.props(s.card)} aria-live="polite">
				<Cover hue={chosen().hue} size={44} />
				<span {...stylex.props(text.stack)}>
					<span {...stylex.props(text.title)}>{chosen().label}</span>
					<span {...stylex.props(text.sub)}>
						{chosen().author} · {chosen().year}
					</span>
				</span>
			</div>
		</div>
	)
}
