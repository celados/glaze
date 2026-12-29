import * as stylex from '@stylexjs/stylex'

import { FeedbackWidget } from '~/patterns/blocks/feedback-widget'

const c = stylex.create({
	frame: {
		position: 'relative',
		height: 360,
		width: '100%',
		maxWidth: 448,
		marginInline: 'auto',
		overflow: 'hidden',
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: 'color-mix(in oklch, currentColor 12%, transparent)',
	},
})

export default function FeedbackWidgetBasic() {
	let attempts = 0
	const send = () =>
		new Promise<void>((resolve, reject) =>
			setTimeout(
				() =>
					++attempts === 1 ? reject(new Error('Network error')) : resolve(),
				900,
			),
		)
	return (
		<div {...stylex.attrs(c.frame)}>
			<FeedbackWidget onSubmit={send} />
		</div>
	)
}
