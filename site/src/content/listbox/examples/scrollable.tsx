import { Listbox } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

const zones = Array.from({ length: 27 }, (_, index) => {
	const offset = index - 12
	const sign = offset < 0 ? '−' : '+'
	return {
		value: `utc${offset}`,
		label: `UTC${sign}${String(Math.abs(offset)).padStart(2, '0')}:00`,
	}
})

export default function ListboxScrollable() {
	return (
		<div {...stylex.props(s.column)}>
			<Listbox
				aria-label="Time zone"
				items={zones}
				defaultValue="utc9"
				maxHeight={200}
			/>
		</div>
	)
}
