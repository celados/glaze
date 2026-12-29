import { IconFolder } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

import { Editable } from '~/patterns/blocks/editable'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: 288 },
})

export default function Placeholder() {
	return (
		<div {...stylex.props(s.stack)}>
			<Editable
				label="Nickname"
				placeholder="Add a nickname"
				icon={IconFolder}
			/>
			<Editable
				label="Name"
				placeholder={{ edit: 'Type a name', preview: 'No name yet' }}
			/>
		</div>
	)
}
