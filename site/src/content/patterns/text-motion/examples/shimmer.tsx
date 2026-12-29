import * as stylex from '@stylexjs/stylex'

import { TextShimmer } from '~/patterns/effects/text-motion'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
	large: { fontSize: 30, lineHeight: '36px', fontWeight: 600 },
	small: { fontSize: 14, lineHeight: '20px' },
})

export default function TextShimmerExample() {
	return (
		<div {...stylex.props(s.column)}>
			<TextShimmer class={stylex.props(s.large).class}>
				Loading projects…
			</TextShimmer>
			<TextShimmer duration={1.5} class={stylex.props(s.small).class}>
				Faster shimmer
			</TextShimmer>
		</div>
	)
}
