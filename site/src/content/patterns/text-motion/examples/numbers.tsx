import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

import { AnimatedNumber, NumberTicker } from '~/patterns/effects/text-motion'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: 48,
	},
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	label: {
		margin: 0,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	number: {
		fontSize: 36,
		lineHeight: '40px',
		fontWeight: 600,
		letterSpacing: '-0.025em',
		color: colors.foreground,
		fontVariantNumeric: 'tabular-nums',
	},
})

export default function NumbersExample() {
	const [users, setUsers] = createSignal(48273)
	onSettled(() => {
		const timer = setInterval(
			() => setUsers((n) => n + Math.floor(Math.random() * 50)),
			2500,
		)
		return () => clearInterval(timer)
	})
	return (
		<div {...stylex.attrs(s.row)}>
			<div {...stylex.attrs(s.column)}>
				<p {...stylex.attrs(s.label)}>Monthly recurring revenue</p>
				<div {...stylex.attrs(s.number)}>
					<AnimatedNumber
						value={129480}
						format={(n) => `$${Math.round(n).toLocaleString()}`}
					/>
				</div>
				<p {...stylex.attrs(s.label)}>Counts up when it scrolls in</p>
			</div>
			<div {...stylex.attrs(s.column)}>
				<p {...stylex.attrs(s.label)}>Active users</p>
				<NumberTicker
					value={users()}
					class={stylex.attrs(s.number).class}
					format={(n) => n.toLocaleString()}
				/>
				<p {...stylex.attrs(s.label)}>Live · updates every 2.5s</p>
			</div>
		</div>
	)
}
