import { Listbox } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 16 },
	column: { width: 200, maxWidth: '100%' },
})

const topics = [
	{ value: 'comments', label: 'Comments' },
	{ value: 'mentions', label: 'Mentions' },
	{ value: 'reactions', label: 'Reactions' },
	{ value: 'sign-ins', label: 'New sign-ins', disabled: true },
	{ value: 'billing', label: 'Billing' },
]

export default function ListboxStates() {
	return (
		<div {...stylex.props(s.row)}>
			<div {...stylex.props(s.column)}>
				<Listbox
					aria-label="Disabled"
					disabled
					items={topics}
					defaultValue="billing"
				/>
			</div>
			<div {...stylex.props(s.column)}>
				<Listbox
					aria-label="Read-only"
					readOnly
					items={topics}
					defaultValue="reactions"
				/>
			</div>
		</div>
	)
}
