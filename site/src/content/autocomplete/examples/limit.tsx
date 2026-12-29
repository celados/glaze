import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal } from 'solid-js'

const s = stylex.create({ column: { width: '100%', maxWidth: 320 } })

const components = [
	'Accordion',
	'Badge',
	'Button',
	'Card',
	'CheckboxGroup',
	'ColorPicker',
	'Combobox',
	'Dialog',
	'Dropdown',
	'InputGroup',
	'RadioGroup',
	'Select',
	'Sidebar',
	'Slider',
	'Switch',
	'Table',
	'Tabs',
]

const LIMIT = 5

export default function AutocompleteLimit() {
	const [query, setQuery] = createSignal('e')
	// Filter here and pass the first few: the list shows what it is given.
	const shown = createMemo(() => {
		const needle = query().trim().toLocaleLowerCase()
		return components
			.filter((c) => c.toLocaleLowerCase().includes(needle))
			.slice(0, LIMIT)
	})
	return (
		<div {...stylex.attrs(s.column)}>
			<Autocomplete
				items={shown()}
				value={query()}
				onValueChange={setQuery}
				filter={false}
			>
				<AutocompleteInput
					placeholder="Find a component…"
					aria-label="Component"
				/>
				<AutocompleteContent emptyText="No component matches." />
			</Autocomplete>
		</div>
	)
}
