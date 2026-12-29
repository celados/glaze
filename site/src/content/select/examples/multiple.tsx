import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
	{ value: 'mango', label: 'Mango' },
]

export default function SelectMultiple() {
	const [picked, setPicked] = createSignal<string[]>(['apple'])
	return (
		<Select
			multiple
			items={fruits}
			value={picked()}
			onValueChange={setPicked}
			placeholder="Pick fruits"
		>
			<SelectTrigger aria-label="Fruits" />
			<SelectContent />
		</Select>
	)
}
