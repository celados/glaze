import * as stylex from '@stylexjs/stylex'

import { KnockoutWheel } from '~/patterns/blocks/knockout-wheel'
import { ROUNDS } from '~/patterns/blocks/knockout-wheel/demo-data'

const s = stylex.create({
	full: { width: '100%' },
})

export default function KnockoutWheelBasic() {
	return (
		<div {...stylex.props(s.full)}>
			<KnockoutWheel rounds={ROUNDS} />
		</div>
	)
}
