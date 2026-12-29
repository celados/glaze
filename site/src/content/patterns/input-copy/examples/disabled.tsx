import * as stylex from '@stylexjs/stylex'

import { InputCopy } from '~/patterns/blocks/input-copy'

const s = stylex.create({ box: { width: 288 } })

export default function Disabled() {
	return (
		<div {...stylex.attrs(s.box)}>
			<InputCopy label="Invite code" value="ABCD-1234-EFGH" disabled />
		</div>
	)
}
