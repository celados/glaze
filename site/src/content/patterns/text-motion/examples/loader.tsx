import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { loaderVariants } from '~/patterns/effects/loader/motion'
import { Loader } from '~/patterns/effects/text-motion'

const s = stylex.create({
	grid: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'flex-start',
		justifyContent: 'center',
		gap: 32,
	},
	cell: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: 80,
	},
	label: {
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
		textAlign: 'center',
	},
})

export default function LoaderExample() {
	return (
		<div {...stylex.props(s.grid)}>
			<For each={loaderVariants}>
				{(variant) => (
					<div {...stylex.props(s.cell)}>
						<Loader variant={variant} size={36} />
						<span {...stylex.props(s.label)}>{variant}</span>
					</div>
				)}
			</For>
		</div>
	)
}
