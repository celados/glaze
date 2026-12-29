import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
})

export default function SelectDisabled() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Select
				disabled
				items={[{ value: 'a', label: 'Option A' }]}
				placeholder="Disabled"
			>
				<SelectTrigger aria-label="Disabled select" />
				<SelectContent />
			</Select>
			<Select
				items={[
					{ value: 'a', label: 'Available' },
					{ value: 'b', label: 'Unavailable', disabled: true },
					{ value: 'c', label: 'Available' },
				]}
				placeholder="Some disabled…"
			>
				<SelectTrigger aria-label="Availability" />
				<SelectContent />
			</Select>
		</div>
	)
}
