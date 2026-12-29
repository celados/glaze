import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 360, maxWidth: '100%' } })

const components = [
	{ value: 'accordion', label: 'Accordion' },
	{ value: 'badge', label: 'Badge' },
	{ value: 'button', label: 'Button' },
	{ value: 'card', label: 'Card' },
	{ value: 'checkbox-group', label: 'CheckboxGroup' },
	{ value: 'color-picker', label: 'ColorPicker' },
	{ value: 'combobox', label: 'Combobox' },
	{ value: 'dialog', label: 'Dialog' },
	{ value: 'dropdown', label: 'Dropdown' },
	{ value: 'input-group', label: 'InputGroup' },
	{ value: 'radio-group', label: 'RadioGroup' },
	{ value: 'select', label: 'Select' },
	{ value: 'sidebar', label: 'Sidebar' },
	{ value: 'slider', label: 'Slider' },
	{ value: 'switch', label: 'Switch' },
	{ value: 'table', label: 'Table' },
	{ value: 'tabs', label: 'Tabs' },
]

export default function ComboboxHideSelected() {
	const [values, setValues] = createSignal<string[]>(['button', 'combobox'])
	return (
		<div {...stylex.attrs(s.column)}>
			{/* hideSelected: a pick leaves the list; the chip is the way back. */}
			<Combobox
				multiple
				hideSelected
				items={components}
				value={values()}
				onValueChange={setValues}
			>
				<ComboboxInput aria-label="Components" placeholder="Add components…" />
				<ComboboxContent
					emptyText="No component found."
					allSelectedText="Every component is added."
				/>
			</Combobox>
		</div>
	)
}
