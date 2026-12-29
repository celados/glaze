import { Separator } from '@celados/glaze/separator'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: 280,
		paddingBlock: 8,
		borderRadius: 12,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	row: {
		display: 'flex',
		justifyContent: 'space-between',
		margin: 0,
		paddingInline: 12,
	},
	value: { margin: 0, color: colors.mutedForeground },
})

const details = [
	['Plan', 'Pro'],
	['Seats', '8 of 10'],
	['Renews', 'December 1, 2026'],
] as const

export default function SeparatorInset() {
	return (
		<div {...stylex.props(s.card)}>
			<For each={details}>
				{([term, value], index) => (
					<>
						{index() > 0 && <Separator inset />}
						<dl {...stylex.props(s.row)}>
							<dt>{term}</dt>
							<dd {...stylex.props(s.value)}>{value}</dd>
						</dl>
					</>
				)}
			</For>
		</div>
	)
}
