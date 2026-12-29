import * as stylex from '@stylexjs/stylex'

import { NotFoundGlitch } from '~/patterns/screens/not-found'

const s = stylex.create({ full: { width: '100%' } })

export default function NotFoundGlitchExample() {
	return (
		<div {...stylex.props(s.full)}>
			<NotFoundGlitch />
		</div>
	)
}
