import { text } from '@celados/glaze/stylex/text'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	pair: {
		display: 'grid',
		gridTemplateColumns: {
			default: '1fr',
			'@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
		},
		gap: 20,
		width: '100%',
		maxWidth: 576,
	},
	specimen: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		minWidth: 0,
	},
	frame: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		width: '100%',
		height: 64,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	// 8px of padding on every side.
	chip: {
		display: 'inline-flex',
		padding: 8,
		borderRadius: shape.bg,
		backgroundColor: colors.tint,
		whiteSpace: 'nowrap',
	},
	// The line box stops at the capitals and the baseline, so 8px reads as 8px.
	trimmed: { textBox: 'trim-both cap alphabetic' },
	caption: { textAlign: 'center' },
})

export default function TypographyTrim() {
	return (
		<div {...stylex.props(s.pair)}>
			<div {...stylex.props(s.specimen)}>
				<div {...stylex.props(s.frame)}>
					<span {...text({}, s.chip)}>
						<span>Draft saved</span>
					</span>
				</div>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">❌</span> Untrimmed: the line box adds 5px
					above the capitals
				</span>
			</div>
			<div {...stylex.props(s.specimen)}>
				<div {...stylex.props(s.frame)}>
					<span {...text({}, s.chip)}>
						<span {...stylex.props(s.trimmed)}>Draft saved</span>
					</span>
				</div>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">✅</span> Trimmed: the padding you set is the
					space you see
				</span>
			</div>
		</div>
	)
}
