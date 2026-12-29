import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { text } from '@celados/glaze/stylex/text'
import { colors, shape, size, spacing } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	demo: { display: 'grid', gap: spacing.space4, justifyItems: 'start' },
	toolbar: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: size.gap,
	},
	chip: {
		display: 'flex',
		alignItems: 'center',
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.bg,
	},
	// ❌ A third height beside the 36px controls.
	off: { height: 40, paddingInline: 14 },
	// ✅ On the ladder: 36px, 28px compact.
	on: { height: size.control, paddingInline: size.itemPx },
})

function Toolbar(props: { chip: stylex.StyleXStyles; label: string }) {
	return (
		<div {...stylex.props(s.toolbar)}>
			<Select
				items={['All issues', 'Assigned to me']}
				defaultValue="All issues"
			>
				<SelectTrigger aria-label="View" />
				<SelectContent />
			</Select>
			<div {...stylex.props(s.chip, props.chip)}>
				<span {...text()}>{props.label}</span>
			</div>
		</div>
	)
}

export default function SizesCustomRow() {
	return (
		<div {...stylex.props(s.demo)}>
			<Toolbar chip={s.off} label="height: 40" />
			<Toolbar chip={s.on} label="size.control" />
		</div>
	)
}
