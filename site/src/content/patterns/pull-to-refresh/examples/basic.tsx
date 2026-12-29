import { colors, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onCleanup } from 'solid-js'

import { PullToRefresh } from '~/patterns/effects/pull-to-refresh'

const s = stylex.create({
	frame: {
		width: '100%',
		maxWidth: 320,
		overflow: 'hidden',
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	feed: { height: 280 },
	row: {
		paddingBlock: 12,
		paddingInline: 16,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		fontSize: typography.fontSize2,
		color: colors.foreground,
	},
})

const INITIAL = [
	'Build passed',
	'Review requested',
	'Comment on #12',
	'Deploy finished',
	'Issue closed',
	'Branch merged',
	'Release tagged',
]

export default function PullToRefreshBasic() {
	const [rows, setRows] = createSignal(INITIAL)
	let disposed = false
	onCleanup(() => {
		disposed = true
	})
	const refresh = async () => {
		await new Promise((resolve) => setTimeout(resolve, 900))
		if (!disposed) setRows((list) => [`Update ${list.length - 6}`, ...list])
	}
	return (
		<div {...stylex.attrs(s.frame)}>
			<PullToRefresh ariaLabel="Updates" styles={s.feed} onRefresh={refresh}>
				<For each={rows()}>
					{(row) => <div {...stylex.attrs(s.row)}>{row}</div>}
				</For>
			</PullToRefresh>
		</div>
	)
}
