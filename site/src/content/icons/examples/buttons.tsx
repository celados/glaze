import { Button } from '@celados/glaze/button'
import {
	IconArrowRight,
	IconMoreHorizontal,
	IconPlus,
} from '@celados/glaze/icons'
import { spacing } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: spacing.space3,
	},
})

// `<Button>` (and `buttonStyle().icon()`) sizes each glyph to `size.icon` and
// draws it at 1.5, then 2 while hovered: hover each one.
export default function IconsButtons() {
	return (
		<div {...stylex.props(s.row)}>
			<Button leadingIcon={IconPlus} label="New issue" />
			<Button
				variant="secondary"
				trailingIcon={IconArrowRight}
				label="Continue"
			/>
			<Button
				variant="ghost"
				leadingIcon={IconMoreHorizontal}
				aria-label="More actions"
			/>
		</div>
	)
}
