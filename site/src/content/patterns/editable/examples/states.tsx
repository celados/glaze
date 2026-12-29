import { FieldGroup } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'

import { Editable } from '~/patterns/blocks/editable'

const s = stylex.create({ box: { width: 288 } })

export default function States() {
	return (
		<div {...stylex.props(s.box)}>
			<FieldGroup>
				<Editable
					label="Slug"
					defaultValue="design studio"
					error="Use lowercase letters and dashes."
				/>
				<Editable label="Team" defaultValue="Engines" success />
				<Editable label="Workspace ID" defaultValue="ws_8f2c" readOnly />
				<Editable label="Owner" defaultValue="Ada Lovelace" disabled />
			</FieldGroup>
		</div>
	)
}
