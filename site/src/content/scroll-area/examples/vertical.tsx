import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	box: {
		height: 200,
		width: 240,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		fontSize: size.text,
		color: colors.foreground,
	},
	rows: { margin: 0, padding: 4, listStyle: 'none' },
	row: { paddingBlock: 6, paddingInline: 12 },
})

const releases = Array.from({ length: 30 }, (_, i) => `Release 1.${30 - i}.0`)

export default function ScrollAreaVertical() {
	return (
		<ScrollArea styles={s.box}>
			<ScrollAreaViewport role="region" aria-label="Releases">
				<ScrollAreaContent>
					<ul {...stylex.attrs(s.rows)}>
						<For each={releases}>
							{(release) => <li {...stylex.attrs(s.row)}>{release}</li>}
						</For>
					</ul>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}
