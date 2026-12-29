import * as stylex from '@stylexjs/stylex'

import { KnockoutBracket } from '~/patterns/blocks/knockout-bracket'
import {
	ROUNDS,
	THIRD_PLACE,
} from '~/patterns/blocks/knockout-bracket/demo-data'

const s = stylex.create({
	full: { width: '100%' },
})

export default function KnockoutBracketBasic() {
	return (
		<div {...stylex.props(s.full)}>
			<KnockoutBracket rounds={ROUNDS} thirdPlace={THIRD_PLACE} />
		</div>
	)
}
