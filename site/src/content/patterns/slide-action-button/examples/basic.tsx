import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import { SlideActionButton } from '~/patterns/effects/slide-action-button'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		width: 288,
		maxWidth: '100%',
	},
	notice: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: typography.fontSize2,
	},
})

export default function SlideActionButtonBasic() {
	const [done, setDone] = createSignal(false)
	let timer: number | undefined
	onCleanup(() => clearTimeout(timer))
	return (
		<div {...stylex.attrs(s.column)}>
			<SlideActionButton
				completeLabel="Ready"
				onComplete={() => {
					setDone(true)
					clearTimeout(timer)
					timer = window.setTimeout(() => setDone(false), 1800)
				}}
			>
				Slide to continue
			</SlideActionButton>
			<p {...stylex.attrs(s.notice)} aria-live="polite">
				{done() ? 'Action completed' : 'Drag the arrow to the end'}
			</p>
		</div>
	)
}
