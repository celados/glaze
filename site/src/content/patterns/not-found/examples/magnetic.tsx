import * as stylex from '@stylexjs/stylex'

import { NotFoundMagnetic } from '~/patterns/screens/not-found'

const s = stylex.create({ full: { width: '100%' } })

export default function NotFoundMagneticExample() {
	return (
		<div {...stylex.attrs(s.full)}>
			<NotFoundMagnetic />
		</div>
	)
}
