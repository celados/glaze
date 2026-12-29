import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import { HoldActionButton } from '~/patterns/effects/hold-action-button'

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

export default function HoldActionButtonBasic() {
	const [confirmed, setConfirmed] = createSignal(false)
	let timer: number | undefined
	const complete = () => {
		setConfirmed(true)
		clearTimeout(timer)
		timer = window.setTimeout(() => setConfirmed(false), 1800)
	}
	onCleanup(() => clearTimeout(timer))
	return (
		<div {...stylex.props(s.column)}>
			<HoldActionButton onHoldComplete={complete}>
				Hold for vertical fill
			</HoldActionButton>
			<HoldActionButton type="horizontal" onHoldComplete={complete}>
				Hold for horizontal fill
			</HoldActionButton>
			<p {...stylex.props(s.notice)} aria-live="polite">
				{confirmed() ? 'Action confirmed' : 'Release early to cancel'}
			</p>
		</div>
	)
}
