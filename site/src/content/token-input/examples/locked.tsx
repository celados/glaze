import {
	TokenInput,
	TokenInputEditor,
	type TokenInputValue,
} from '@celados/glaze/token-input'
import * as stylex from '@stylexjs/stylex'

const draft: TokenInputValue = [
	'Ask ',
	{ type: 'mention', value: 'ines', label: 'Inès Moreau' },
	' about the release',
]

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 360,
		maxWidth: '100%',
	},
})

export default function TokenInputLocked() {
	return (
		<div {...stylex.attrs(s.column)}>
			<TokenInput defaultValue={draft} readOnly>
				<TokenInputEditor aria-label="Read-only message" />
			</TokenInput>
			<TokenInput defaultValue={draft} disabled>
				<TokenInputEditor aria-label="Disabled message" />
			</TokenInput>
		</div>
	)
}
