import { text } from '@celados/glaze/stylex/text'
import { colors, spacing } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	demo: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
		gap: spacing.space6,
		width: '100%',
	},
	column: { display: 'grid', gap: spacing.space1, alignContent: 'start' },
	label: { marginBottom: spacing.space2 },
	// ❌ What the rules replace, written the way apps write it.
	eyebrow: {
		fontSize: 11,
		fontWeight: 600,
		letterSpacing: '0.08em',
		textTransform: 'uppercase',
		color: colors.mutedForeground,
	},
	title: { margin: 0, fontSize: 18, fontWeight: 700 },
	faded: { margin: 0, fontSize: 13, opacity: 0.5 },
})

export default function TypographyNoGos() {
	return (
		<div {...stylex.props(s.demo)}>
			<div {...stylex.props(s.column)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					❌ Raw styles
				</span>
				<span {...stylex.props(s.eyebrow)}>Billing</span>
				<h3 {...stylex.props(s.title)}>Payment method</h3>
				<p {...stylex.props(s.faded)}>Visa ending in 4242</p>
			</div>
			<div {...stylex.props(s.column)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					✅ text()
				</span>
				<h3 {...text({ role: 'title' })}>Payment method</h3>
				<p {...text({ role: 'caption', tone: 'muted' })}>Visa ending in 4242</p>
			</div>
		</div>
	)
}
