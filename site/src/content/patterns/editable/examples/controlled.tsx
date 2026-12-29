import { Button } from '@celados/glaze/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Editable } from '~/patterns/blocks/editable'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: 288 },
})

export default function Controlled() {
	const [title, setTitle] = createSignal('Draft')
	const [editing, setEditing] = createSignal(false)
	return (
		<div {...stylex.props(s.stack)}>
			<Button
				label="Rename"
				variant="secondary"
				onClick={() => {
					setEditing(true)
				}}
			/>
			<Editable
				label="Title"
				value={title()}
				onValueChange={(next) => {
					setTitle(next)
				}}
				edit={editing()}
				onEditChange={(next) => {
					setEditing(next)
				}}
			/>
		</div>
	)
}
