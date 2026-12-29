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
		width: 360,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		fontSize: size.text,
		color: colors.foreground,
	},
	months: { display: 'flex', gap: 8, padding: 12, width: 'max-content' },
	month: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 112,
		height: 80,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.bg,
	},
})

const months = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
]

export default function ScrollAreaHorizontal() {
	return (
		<ScrollArea type="auto" styles={s.box}>
			<ScrollAreaViewport role="region" aria-label="Months">
				<ScrollAreaContent>
					<div {...stylex.props(s.months)}>
						<For each={months}>
							{(month) => <div {...stylex.props(s.month)}>{month}</div>}
						</For>
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}
