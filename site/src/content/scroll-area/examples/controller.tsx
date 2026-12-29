import {
	createScrollAreaController,
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button } from '@celados/glaze/stylex/button'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	row: { display: 'flex', gap: 8 },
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
	item: { paddingBlock: 6, paddingInline: 12 },
})

const rows = Array.from({ length: 40 }, (_, i) => `Message ${i + 1}`)

export default function ScrollAreaControlled() {
	const scroller = createScrollAreaController()
	const [atEnd, setAtEnd] = createSignal(false)
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => scroller.scrollToStart()}
				>
					Top
				</button>
				<button
					type="button"
					disabled={atEnd()}
					{...button({ variant: 'secondary' })}
					onClick={() => scroller.scrollToEnd()}
				>
					Bottom
				</button>
			</div>
			<ScrollArea controller={scroller} styles={s.box}>
				<ScrollAreaViewport
					role="region"
					aria-label="Messages"
					onScroll={() => setAtEnd(scroller.isAtEnd())}
				>
					<ScrollAreaContent>
						<ul {...stylex.attrs(s.rows)}>
							<For each={rows}>
								{(row) => <li {...stylex.attrs(s.item)}>{row}</li>}
							</For>
						</ul>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</div>
	)
}
