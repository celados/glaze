import { Listbox } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ fit: { width: 'fit-content', maxWidth: '100%' } })

export default function ListboxHorizontal() {
	return (
		<div {...stylex.props(s.fit)}>
			<Listbox
				aria-label="Size"
				orientation="horizontal"
				items={['S', 'M', 'L', 'XL']}
				defaultValue="M"
			/>
		</div>
	)
}
