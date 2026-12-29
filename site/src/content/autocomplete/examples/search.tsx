import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import { IconSearch } from '@celados/glaze/icons'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

const s = stylex.create({
	column: {
		width: 288,
		maxWidth: '100%',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
	note: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
	},
})

const fruits = [
	'Apple',
	'Apricot',
	'Avocado',
	'Banana',
	'Blackberry',
	'Blueberry',
	'Cherry',
	'Mango',
	'Orange',
	'Peach',
	'Pear',
]

export default function AutocompleteSearch() {
	const [searched, setSearched] = createSignal('')
	return (
		<div {...stylex.attrs(s.column)}>
			<Autocomplete
				items={[
					{ type: 'group', label: 'Recent', items: ['Peach', 'Pear'] },
					{ type: 'separator' },
					{ type: 'group', label: 'All', items: fruits },
				]}
				submitOnSelect
				onSubmit={(text) => setSearched(text)}
			>
				<AutocompleteInput
					aria-label="Search"
					icon={IconSearch}
					clearable
					placeholder="Search fruits"
				/>
				<AutocompleteContent />
			</Autocomplete>
			<Show when={searched()}>
				<p {...stylex.attrs(s.note)}>Searched for “{searched()}”</p>
			</Show>
		</div>
	)
}
