import { Listbox } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

const topics = [
	{ value: 'comments', label: 'Comments' },
	{ value: 'mentions', label: 'Mentions' },
	{ value: 'reactions', label: 'Reactions' },
	{ value: 'sign-ins', label: 'New sign-ins', disabled: true },
	{ value: 'billing', label: 'Billing' },
]

export default function ListboxBasic() {
	const [topic, setTopic] = createSignal<string | null>('mentions')
	return (
		<div {...stylex.attrs(s.column)}>
			<Listbox
				aria-label="Topic"
				items={topics}
				value={topic()}
				onValueChange={setTopic}
			/>
		</div>
	)
}
