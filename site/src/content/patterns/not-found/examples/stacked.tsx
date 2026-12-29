import * as stylex from '@stylexjs/stylex'

import { NotFoundStacked } from '~/patterns/screens/not-found'

const s = stylex.create({ full: { width: '100%' } })

export default function NotFoundStackedExample() {
	return (
		<div {...stylex.attrs(s.full)}>
			<NotFoundStacked />
		</div>
	)
}
