import { kbd, kbdGlyph } from '@celados/glaze/stylex/kbd'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: 12 },
})

export default function KbdKey() {
	return (
		<div {...stylex.props(s.row)}>
			<kbd {...kbd()}>Esc</kbd>
			<kbd {...kbdGlyph()}>↵</kbd>
			<kbd {...kbd()}>Tab</kbd>
		</div>
	)
}
