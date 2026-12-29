import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
	{ value: 'mango', label: 'Mango' },
]

export default function SelectBasic() {
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<Select
			items={fruits}
			value={value()}
			onValueChange={setValue}
			placeholder="Select a fruit…"
		>
			<SelectTrigger aria-label="Fruit" />
			<SelectContent />
		</Select>
	)
}
