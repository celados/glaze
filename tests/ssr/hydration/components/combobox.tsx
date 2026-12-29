import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '../../../../src/components/combobox'

const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
]

export const claim = '[data-slot="combobox-input"], [data-slot="combobox-chip"]'

export function Fixture() {
	return (
		<>
			{/* `items` on the root: the server knows the chosen label and the chips. */}
			<Combobox items={fruits} defaultValue="banana" name="fruit">
				<ComboboxInput aria-label="Server fruit" />
				<ComboboxContent />
			</Combobox>
			<Combobox items={fruits} multiple defaultValue={['apple', 'cherry']}>
				<ComboboxInput aria-label="Server fruits" />
				<ComboboxContent />
			</Combobox>
		</>
	)
}
