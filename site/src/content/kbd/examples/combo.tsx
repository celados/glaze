import { KeyCaps } from '@celados/glaze/kbd'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
})

export default function KbdCombo() {
	return (
		<div {...stylex.attrs(s.row)}>
			{/* ⌘K on a Mac, Ctrl K elsewhere */}
			<KeyCaps keys="mod+k" />
			<KeyCaps keys="mod+shift+p" />
			<KeyCaps keys="alt+arrowup" />
			<KeyCaps keys="pageup" />
		</div>
	)
}
