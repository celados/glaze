import type { JSX } from '@solidjs/web'

import {
	Combobox,
	ComboboxContent,
	ComboboxCreate,
	ComboboxInput,
	ComboboxItem,
} from '@celados/glaze/combobox'
import { IconSearch } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's combobox playground (lib/docs/playgrounds/combobox.tsx): one or many
// picks, a row that creates the query, picked rows leaving the list, then the
// field's variant, icon, clear button, error and disabled state, over the
// library's own component list. Hiding picked rows needs chips to deselect
// from, so it applies with Multiple only.

const s = stylex.create({
	demo: { paddingTop: 24 },
	field: { width: 280, maxWidth: '100%' },
})

type Item = { value: string; label: string }

const components: Item[] = [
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

const COPY = {
	placeholder: 'Pick a component…',
	placeholderMultiple: 'Add components…',
	empty: 'No component found.',
	allSelected: 'Every component is added.',
	error: 'Pick one to continue.',
}

/** A new row from the query: the label as typed, a slug for the value. */
const fromQuery = (query: string): Item => ({
	value: query.trim().toLowerCase().replace(/\s+/g, '-'),
	label: query.trim(),
})

type Parts = {
	values: PlaygroundValues
	items: Item[]
	field: () => JSX.Element
	content: (onCreate: (item: Item) => void) => JSX.Element
}

function Single(props: Parts) {
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<Combobox
			items={props.items}
			value={value()}
			onValueChange={setValue}
			disabled={props.values.disabled === true}
		>
			{props.field()}
			{props.content((item) => setValue(item.value))}
		</Combobox>
	)
}

function Multiple(props: Parts) {
	const [values, setValues] = createSignal<string[]>(['button', 'combobox'])
	return (
		<Combobox
			multiple
			items={props.items}
			value={values()}
			onValueChange={setValues}
			hideSelected={props.values.hideSelected === true}
			disabled={props.values.disabled === true}
		>
			{props.field()}
			{props.content((item) => setValues((list) => [...list, item.value]))}
		</Combobox>
	)
}

function ComboboxPlayground(props: { values: PlaygroundValues }) {
	// State, so a created row joins the list and survives a mode flip.
	const [items, setItems] = createSignal(components)
	const field = () => (
		<ComboboxInput
			aria-label="Components"
			placeholder={
				props.values.multiple ? COPY.placeholderMultiple : COPY.placeholder
			}
			variant={
				props.values.variant === 'borderless' ? 'borderless' : 'bordered'
			}
			icon={props.values.icon ? IconSearch : undefined}
			clearable={props.values.clearable === true}
			error={props.values.error ? COPY.error : undefined}
		/>
	)
	const content = (onCreate: (item: Item) => void) => (
		<ComboboxContent emptyText={COPY.empty} allSelectedText={COPY.allSelected}>
			{props.values.creatable
				? (state) => (
						<>
							<For each={state.items as Item[]}>
								{(item) => (
									<ComboboxItem value={item.value} label={item.label} />
								)}
							</For>
							<ComboboxCreate
								onCreate={(query) => {
									const item = fromQuery(query)
									setItems((list) => [...list, item])
									onCreate(item)
								}}
							/>
						</>
					)
				: undefined}
		</ComboboxContent>
	)
	const parts = {
		get values() {
			return props.values
		},
		get items() {
			return items()
		},
		field,
		content,
	}
	return (
		<div {...stylex.props(s.demo)}>
			<div {...stylex.props(s.field)}>
				{/* Two roots rather than one with a changing `multiple`: the value's shape differs. */}
				<Show when={props.values.multiple} fallback={<Single {...parts} />}>
					<Multiple {...parts} />
				</Show>
			</div>
		</div>
	)
}

function code(values: PlaygroundValues) {
	const multiple = values.multiple === true
	const creatable = values.creatable === true
	const hideSelected = multiple && values.hideSelected === true
	const root = [
		...(multiple ? ['multiple'] : []),
		'items={items()}',
		...(multiple
			? ['value={values()}', 'onValueChange={setValues}']
			: ['value={value()}', 'onValueChange={setValue}']),
		...(hideSelected ? ['hideSelected'] : []),
		...(values.disabled ? ['disabled'] : []),
	]
	const field = [
		'aria-label="Components"',
		`placeholder="${multiple ? COPY.placeholderMultiple : COPY.placeholder}"`,
		...(values.variant !== 'bordered' ? [`variant="${values.variant}"`] : []),
		...(values.icon ? ['icon={IconSearch}'] : []),
		...(values.clearable ? ['clearable'] : []),
		...(values.error ? [`error="${COPY.error}"`] : []),
	]
	const contentProps = [
		`emptyText="${COPY.empty}"`,
		...(hideSelected ? [`allSelectedText="${COPY.allSelected}"`] : []),
	].join(' ')
	const pick = multiple
		? 'setValues((list) => [...list, item.value])'
		: 'setValue(item.value)'
	const content = creatable
		? `\t<ComboboxContent ${contentProps}>
		{(state) => (
			<>
				<For each={state.items as Item[]}>
					{(item) => <ComboboxItem value={item.value} label={item.label} />}
				</For>
				{/* The typed label becomes the item, and the pick. */}
				<ComboboxCreate
					onCreate={(query) => {
						const item = { value: query.toLowerCase().replace(/\\s+/g, '-'), label: query }
						setItems((list) => [...list, item])
						${pick}
					}}
				/>
			</>
		)}
	</ComboboxContent>`
		: `\t<ComboboxContent ${contentProps} />`
	const parts = [
		'Combobox',
		'ComboboxContent',
		...(creatable ? ['ComboboxCreate'] : []),
		'ComboboxInput',
		...(creatable ? ['ComboboxItem'] : []),
	]
	const imports = [
		`import {\n${parts.map((part) => `\t${part},`).join('\n')}\n} from '@celados/glaze/combobox'`,
		...(values.icon
			? ["import { IconSearch } from '@celados/glaze/icons'"]
			: []),
		`import { createSignal${creatable ? ', For' : ''} } from 'solid-js'`,
	]
	const state = [
		...(creatable ? ['type Item = { value: string; label: string }', ''] : []),
		`const [items, setItems] = createSignal${creatable ? '<Item[]>' : ''}(components)`,
		multiple
			? "const [values, setValues] = createSignal<string[]>(['button', 'combobox'])"
			: 'const [value, setValue] = createSignal<string | null>(null)',
	]
	return `${imports.join('\n')}

${state.join('\n')}

<Combobox ${root.join(' ')}>
	<ComboboxInput ${field.join(' ')} />
${content}
</Combobox>`
}

export default {
	Component: ComboboxPlayground,
	controls: [
		{ key: 'multiple', label: 'Multiple', section: 'Combobox', toggle: true },
		{ key: 'creatable', label: 'Create from query', toggle: true },
		{
			key: 'hideSelected',
			label: 'Hide picked rows',
			toggle: true,
			// Hiding picked rows is a multiple combobox's: one pick closes the list.
			disabled: (values) => values.multiple !== true,
			shows: (values) =>
				values.multiple === true && values.hideSelected === true,
		},
		{
			key: 'variant',
			label: 'Variant',
			section: 'Field',
			options: [
				{ value: 'bordered', label: 'Bordered' },
				{ value: 'borderless', label: 'Borderless' },
			],
		},
		{ key: 'icon', label: 'Leading icon', toggle: true },
		{ key: 'clearable', label: 'Clear button', toggle: true },
		{ key: 'error', label: 'Error', toggle: true },
		{ key: 'disabled', label: 'Disabled', toggle: true },
	],
	initial: {
		multiple: true,
		creatable: false,
		hideSelected: false,
		variant: 'bordered',
		icon: false,
		clearable: false,
		error: false,
		disabled: false,
	},
	code,
	stage: { minHeight: 360, align: 'top' },
} satisfies Playground
