import { Radio, RadioGroup } from '@celados/glaze/radio'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const options = ['Option A', 'Option B', 'Option C']

const s = stylex.create({
	column: { width: 288, maxWidth: '100%' },
})

export default function RadioBasic() {
	const [selected, setSelected] = createSignal<string | null>('Option A')
	return (
		<div {...stylex.attrs(s.column)}>
			<RadioGroup
				aria-label="Options"
				value={selected()}
				onValueChange={setSelected}
			>
				<For each={options}>
					{(option, index) => (
						<Radio index={index()} value={option} label={option} />
					)}
				</For>
			</RadioGroup>
		</div>
	)
}
