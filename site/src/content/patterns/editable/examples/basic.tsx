import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Editable } from '~/patterns/blocks/editable'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 8, width: 288 },
	saved: {
		margin: 0,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
})

export default function Basic() {
	const [name, setName] = createSignal('Design studio')
	return (
		<div {...stylex.props(s.stack)}>
			<Editable
				label="Workspace name"
				value={name()}
				onValueChange={(next) => {
					setName(next)
				}}
				description="Enter saves, Escape restores."
			/>
			<p {...stylex.props(s.saved)}>Saved: {name()}</p>
		</div>
	)
}
