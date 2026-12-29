import * as stylex from '@stylexjs/stylex'

import { ExpandingArrowButton } from '~/patterns/effects/expanding-arrow-button'

const s = stylex.create({
	column: { width: 288, maxWidth: '100%' },
})

export default function ExpandingArrowButtonBasic() {
	return (
		<div {...stylex.props(s.column)}>
			<ExpandingArrowButton>Book a demo</ExpandingArrowButton>
		</div>
	)
}
