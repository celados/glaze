import { StatusGlyph } from '@celados/glaze/status-glyph'
import { colors } from '@celados/glaze/tokens.stylex'
import {
	danger,
	info,
	success,
	warning,
} from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	glyph: { width: 24, height: 24 },
	// The cut-out mark paints in the page color.
	mark: { stroke: colors.background },
	info: { color: info.primary },
	success: { color: success.primary },
	warning: { color: warning.primary },
	error: { color: danger.primary },
})

const statuses = ['info', 'success', 'warning', 'error'] as const

export default function StatusGlyphBasic() {
	return (
		<For each={statuses}>
			{(status) => (
				<StatusGlyph
					status={status}
					strokeClass={stylex.attrs(s.mark).class}
					{...stylex.attrs(s.glyph, s[status])}
				/>
			)}
		</For>
	)
}
