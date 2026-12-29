import * as stylex from '@stylexjs/stylex'

import { NotFoundTerminal } from '~/patterns/screens/not-found'

const s = stylex.create({ full: { width: '100%' } })

export default function NotFoundTerminalExample() {
	return (
		<div {...stylex.props(s.full)}>
			<NotFoundTerminal />
		</div>
	)
}
