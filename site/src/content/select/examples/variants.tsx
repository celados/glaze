import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
})

const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
]

export default function SelectVariants() {
	return (
		<div {...stylex.props(s.row)}>
			<Select items={fruits} placeholder="Bordered">
				<SelectTrigger variant="bordered" aria-label="Fruit" />
				<SelectContent />
			</Select>
			<Select items={fruits} placeholder="Borderless">
				<SelectTrigger variant="borderless" aria-label="Fruit" />
				<SelectContent />
			</Select>
		</div>
	)
}
