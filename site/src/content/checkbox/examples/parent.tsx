import { CheckboxGroup, CheckboxItem } from '@celados/glaze/checkbox'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const toppings = [
	{ value: 'cheese', label: 'Cheese' },
	{ value: 'mushrooms', label: 'Mushrooms' },
	{ value: 'olives', label: 'Olives' },
	{ value: 'peppers', label: 'Peppers', disabled: true },
]

const s = stylex.create({
	column: { width: 288, maxWidth: '100%' },
})

export default function CheckboxParent() {
	const [value, setValue] = createSignal(['cheese', 'peppers'])
	return (
		<div {...stylex.attrs(s.column)}>
			<CheckboxGroup
				aria-label="Toppings"
				name="toppings"
				value={value()}
				onValueChange={setValue}
				allValues={toppings.map((topping) => topping.value)}
			>
				<CheckboxItem index={0} parent label="All toppings" />
				<For each={toppings}>
					{(topping, index) => (
						<CheckboxItem
							index={index() + 1}
							value={topping.value}
							label={topping.label}
							disabled={topping.disabled}
						/>
					)}
				</For>
			</CheckboxGroup>
		</div>
	)
}
