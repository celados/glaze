import { surface } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { colors, shape, spacing } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	demo: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
		gap: spacing.space5,
		width: '100%',
	},
	column: { display: 'grid', gap: spacing.space2 },
	outer: { padding: 8, borderRadius: shape.sheet },
	inner: { height: 96, backgroundColor: colors.muted },
	// ❌ The outer radius repeated inside an 8px inset: the gap pinches at the corners.
	same: { borderRadius: shape.sheet },
	// ✅ Concentric: inner = outer − inset, 24 − 8 = 16.
	concentric: { borderRadius: shape.panel },
})

export default function SurfacesCorners() {
	return (
		<div {...stylex.props(s.demo)}>
			<div {...stylex.props(s.column)}>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					❌ 24 inside 24
				</span>
				<div {...surface({ level: 3 }, s.outer)}>
					<div {...stylex.props(s.inner, s.same)} />
				</div>
			</div>
			<div {...stylex.props(s.column)}>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					✅ 16 inside 24
				</span>
				<div {...surface({ level: 3 }, s.outer)}>
					<div {...stylex.props(s.inner, s.concentric)} />
				</div>
			</div>
		</div>
	)
}
