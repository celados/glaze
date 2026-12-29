import * as stylex from '@stylexjs/stylex'

import { NotFoundSpotlight } from '~/patterns/screens/not-found'

const s = stylex.create({ full: { width: '100%' } })

export default function NotFoundSpotlightExample() {
	return (
		<div {...stylex.attrs(s.full)}>
			<NotFoundSpotlight />
		</div>
	)
}
