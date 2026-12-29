import {
	Combobox,
	ComboboxContent,
	ComboboxCreate,
	ComboboxInput,
	ComboboxItem,
} from '@celados/glaze/combobox'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({ column: { width: 360, maxWidth: '100%' } })

type Component = { value: string; label: string }

const initial: Component[] = [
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

/** A new row from the query: the label as typed, a slug for the value. */
const fromQuery = (query: string): Component => ({
	value: query.trim().toLowerCase().replace(/\s+/g, '-'),
	label: query.trim(),
})

export default function ComboboxCreating() {
	const [components, setComponents] = createSignal(initial)
	const [picked, setPicked] = createSignal<string[]>(['button', 'combobox'])
	return (
		<div {...stylex.props(s.column)}>
			<Combobox multiple value={picked()} onValueChange={setPicked}>
				<ComboboxInput aria-label="Components" placeholder="Add components…" />
				<ComboboxContent emptyText="No component found.">
					<For each={components()}>
						{(item) => <ComboboxItem value={item.value} label={item.label} />}
					</For>
					<ComboboxCreate
						onCreate={(query) => {
							const item = fromQuery(query)
							setComponents((list) => [...list, item])
							setPicked((list) => [...list, item.value])
						}}
					/>
				</ComboboxContent>
			</Combobox>
		</div>
	)
}
