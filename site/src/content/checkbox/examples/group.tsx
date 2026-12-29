import { CheckboxGroup, CheckboxItem } from '@celados/glaze/checkbox'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const fruits = ['Apples', 'Bananas', 'Cherries', 'Dates']

const s = stylex.create({
	column: { width: 288, maxWidth: '100%' },
})

export default function CheckboxGroupBasic() {
	const [checked, setChecked] = createSignal(['Apples'])
	return (
		<div {...stylex.props(s.column)}>
			<CheckboxGroup
				aria-label="Fruits"
				value={checked()}
				onValueChange={setChecked}
			>
				<For each={fruits}>
					{(fruit, index) => (
						<CheckboxItem index={index()} value={fruit} label={fruit} />
					)}
				</For>
			</CheckboxGroup>
		</div>
	)
}
