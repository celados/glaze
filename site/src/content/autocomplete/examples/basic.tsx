import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import * as stylex from '@stylexjs/stylex'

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

export default function AutocompleteBasic() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Autocomplete items={components} defaultValue="Ta">
				<AutocompleteInput
					placeholder="Find a component…"
					aria-label="Component"
				/>
				<AutocompleteContent emptyText="No component matches." />
			</Autocomplete>
		</div>
	)
}
