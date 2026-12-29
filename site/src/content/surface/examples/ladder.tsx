import { surface } from '@celados/glaze/stylex/surface'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
		gap: 16,
		width: '100%',
		maxWidth: 480,
	},
	tile: {
		display: 'flex',
		alignItems: 'flex-end',
		height: 72,
		padding: 8,
		boxSizing: 'border-box',
		borderRadius: 12,
		fontSize: size.caption,
		color: colors.mutedForeground,
	},
})

const levels = [1, 2, 3, 4, 5, 6, 7, 8]

export default function SurfaceLadder() {
	return (
		<div {...stylex.props(s.grid)}>
			<For each={levels}>
				{(level) => <div {...surface({ level }, s.tile)}>Level {level}</div>}
			</For>
		</div>
	)
}
