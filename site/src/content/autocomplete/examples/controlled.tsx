import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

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

export default function AutocompleteControlled() {
	const [value, setValue] = createSignal('Cherry')
	return (
		<div {...stylex.props(s.column)}>
			<Autocomplete items={fruits} value={value()} onValueChange={setValue}>
				<AutocompleteInput
					aria-label="Favorite fruit"
					triggerLabel="Show fruits"
					error={value() === '' ? 'Type a fruit.' : undefined}
				/>
				<AutocompleteContent />
			</Autocomplete>
		</div>
	)
}
