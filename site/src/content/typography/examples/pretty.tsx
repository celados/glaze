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
		boxSizing: 'border-box',
		width: '100%',
		paddingInline: 16,
		paddingBlock: 20,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	sample: { width: 214, maxWidth: '100%' },
	wrap: { textWrap: 'wrap' },
	pretty: { textWrap: 'pretty' },
	caption: { textAlign: 'center' },
	code: { fontFamily: 'ui-monospace, monospace' },
})

const sample =
	'Hover glides from item to item instead of blinking, so the highlight always sits under your cursor.'

export default function TypographyPretty() {
	return (
		<div {...stylex.props(s.pair)}>
			<div {...stylex.props(s.specimen)}>
				<div {...stylex.props(s.frame)}>
					<p {...text({ tone: 'muted' }, s.sample, s.wrap)}>{sample}</p>
				</div>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">❌</span>{' '}
					<code {...stylex.props(s.code)}>wrap</code> leaves one word alone
				</span>
			</div>
			<div {...stylex.props(s.specimen)}>
				<div {...stylex.props(s.frame)}>
					<p {...text({ tone: 'muted' }, s.sample, s.pretty)}>{sample}</p>
				</div>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">✅</span>{' '}
					<code {...stylex.props(s.code)}>pretty</code> brings a word down to
					join it
				</span>
			</div>
		</div>
	)
}
