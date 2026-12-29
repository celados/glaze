import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { text } from '@celados/glaze/stylex/text'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	box: {
		boxSizing: 'border-box',
		width: 288,
		maxWidth: '100%',
		height: 256,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	rows: { display: 'flex', flexDirection: 'column', padding: 12 },
	row: { paddingInline: 12, paddingBlock: 8, whiteSpace: 'nowrap' },
})

const releases = Array.from(
	{ length: 24 },
	(_, i) => `v1.${23 - i}.0 — maintenance release`,
)

export default function ScrollbarsFade() {
	return (
		<ScrollArea styles={s.box}>
			{/* `fade` dissolves the edges with more to scroll; CSS only. */}
			<ScrollAreaViewport role="region" aria-label="Releases" fade="vertical">
				<ScrollAreaContent>
					<div {...stylex.attrs(s.rows)}>
						<For each={releases}>
							{(release) => <div {...text({}, s.row)}>{release}</div>}
						</For>
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}
