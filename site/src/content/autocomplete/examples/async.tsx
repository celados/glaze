import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import { IconSearch } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { useAsyncOptions } from '@ui-sdk/solid/async-options'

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

// A pretend search: the component names, half a second later.
function searchComponents(query: string, { signal }: { signal: AbortSignal }) {
	return new Promise<string[]>((resolve, reject) => {
		const timer = setTimeout(() => {
			const needle = query.trim().toLocaleLowerCase()
			resolve(components.filter((c) => c.toLocaleLowerCase().includes(needle)))
		}, 500)
		signal.addEventListener('abort', () => {
			clearTimeout(timer)
			reject(signal.reason)
		})
	})
}

export default function AutocompleteAsync() {
	const results = useAsyncOptions(searchComponents, {
		query: 'dia',
		immediate: true,
		minLength: 1,
	})
	return (
		<div {...stylex.attrs(s.column)}>
			<Autocomplete
				items={results.items}
				defaultValue="dia"
				filter={false}
				status={results.status}
				onValueChange={(value) => results.setQuery(value)}
			>
				<AutocompleteInput
					icon={IconSearch}
					placeholder="Search the docs…"
					aria-label="Search the docs"
				/>
				<AutocompleteContent emptyText="No results." />
			</Autocomplete>
		</div>
	)
}
