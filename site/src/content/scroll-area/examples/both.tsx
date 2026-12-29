import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaCorner,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	box: {
		height: 200,
		width: 320,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		fontSize: size.text,
		color: colors.foreground,
	},
	lines: { margin: 0, padding: 12, whiteSpace: 'pre', fontFamily: font.mono },
})

const log = Array.from(
	{ length: 40 },
	(_, i) =>
		`12:${String(i).padStart(2, '0')}:04  GET /api/projects?page=${i + 1}&size=50  200  ${80 + i * 3}ms`,
).join('\n')

export default function ScrollAreaBoth() {
	return (
		<ScrollArea type="auto" styles={s.box}>
			<ScrollAreaViewport role="region" aria-label="Request log">
				<ScrollAreaContent>
					<pre {...stylex.attrs(s.lines)}>{log}</pre>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
			<ScrollAreaScrollbar orientation="horizontal" />
			<ScrollAreaCorner />
		</ScrollArea>
	)
}
