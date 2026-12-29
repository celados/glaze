import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
	type ScrollAreaType,
} from '@celados/glaze/scroll-area'
import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, 200px)',
		gap: 16,
	},
	stack: { display: 'flex', flexDirection: 'column', gap: 8 },
	label: {
		fontFamily: font.mono,
		fontSize: size.text,
		color: colors.mutedForeground,
	},
	box: {
		height: 140,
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

const types: ScrollAreaType[] = ['hover', 'scroll', 'auto', 'always']
const rows = Array.from({ length: 20 }, (_, i) => `Row ${i + 1}`)

export default function ScrollAreaTypes() {
	return (
		<div {...stylex.attrs(s.grid)}>
			<For each={types}>
				{(type) => (
					<div {...stylex.attrs(s.stack)}>
						<code {...stylex.attrs(s.label)}>type="{type}"</code>
						<ScrollArea type={type} styles={s.box}>
							<ScrollAreaViewport role="region" aria-label={`Rows, ${type}`}>
								<ScrollAreaContent>
									<ul {...stylex.attrs(s.rows)}>
										<For each={rows}>
											{(row) => <li {...stylex.attrs(s.row)}>{row}</li>}
										</For>
									</ul>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
					</div>
				)}
			</For>
		</div>
	)
}
