import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { text } from '@celados/glaze/stylex/text'
import { colors, shape, spacing } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	area: { width: '100%' },
	months: { display: 'flex', gap: spacing.space2, padding: spacing.space3 },
	month: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 112,
		height: 80,
		boxSizing: 'border-box',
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

export default function ScrollbarsHorizontal() {
	return (
		<ScrollArea styles={s.area}>
			<ScrollAreaViewport role="region" aria-label="Months" fade="horizontal">
				{/* With a horizontal scrollbar the content grows as wide as it needs. */}
				<ScrollAreaContent>
					<div {...stylex.props(s.months)}>
						<For each={months}>
							{(month) => <span {...text({}, s.month)}>{month}</span>}
						</For>
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}
