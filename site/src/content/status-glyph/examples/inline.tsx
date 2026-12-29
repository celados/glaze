import { StatusGlyph } from '@celados/glaze/status-glyph'
import { colors, font } from '@celados/glaze/tokens.stylex'
import { success } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: 8 },
	glyph: { width: 16, height: 16, flexShrink: 0, color: success.primary },
	mark: { stroke: colors.background },
	text: { fontVariationSettings: font.semibold },
})

export default function StatusGlyphInline() {
	return (
		<p {...stylex.props(s.row)}>
			<StatusGlyph
				status="success"
				strokeClass={stylex.props(s.mark).class}
				{...stylex.props(s.glyph)}
			/>
			<span {...stylex.props(s.text)}>All checks passed</span>
		</p>
	)
}
