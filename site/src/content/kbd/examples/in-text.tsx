import { KeyCaps } from '@celados/glaze/kbd'
import { kbd } from '@celados/glaze/stylex/kbd'
import { text } from '@celados/glaze/stylex/text'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	prose: { maxWidth: 384, margin: 0, lineHeight: '24px' },
})

export default function KbdInText() {
	return (
		<p {...text({ role: 'subtitle' }, s.prose)}>
			Press <KeyCaps keys="mod+k" /> to search every page, or{' '}
			<kbd {...kbd()}>/</kbd> from anywhere outside a field.
		</p>
	)
}
