import * as stylex from '@stylexjs/stylex'

import { Editable } from '~/patterns/blocks/editable'

const s = stylex.create({ box: { width: 288 } })

export default function DoubleClick() {
	return (
		<div {...stylex.attrs(s.box)}>
			<Editable
				label="Project"
				defaultValue="Glaze"
				activationMode="dblclick"
				submitMode="enter"
				description="Double-click to rename."
			/>
		</div>
	)
}
