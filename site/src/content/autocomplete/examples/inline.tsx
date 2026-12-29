import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: {
		display: 'flex',
		flexDirection: { default: 'column', '@media (min-width: 640px)': 'row' },
		gap: 12,
		width: '100%',
		maxWidth: 576,
	},
	cell: { flex: 1, minWidth: 0 },
})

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

export default function AutocompleteInline() {
	return (
		<div {...stylex.attrs(s.row)}>
			<div {...stylex.attrs(s.cell)}>
				<Autocomplete items={components} defaultValue="Dro" inlineComplete>
					<AutocompleteInput
						placeholder="With completion"
						aria-label="With completion"
					/>
					<AutocompleteContent emptyText="No component matches." />
				</Autocomplete>
			</div>
			<div {...stylex.attrs(s.cell)}>
				<Autocomplete items={components} defaultValue="Car">
					<AutocompleteInput placeholder="List only" aria-label="List only" />
					<AutocompleteContent emptyText="No component matches." />
				</Autocomplete>
			</div>
		</div>
	)
}
