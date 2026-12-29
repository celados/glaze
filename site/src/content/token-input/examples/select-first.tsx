import { IconFile } from '@celados/glaze/icons'
import {
	TokenInput,
	TokenInputEditor,
	type TokenInputValue,
} from '@celados/glaze/token-input'
import * as stylex from '@stylexjs/stylex'

const draft: TokenInputValue = [
	'Summarize ',
	{ type: 'file', value: 'src/routes.ts', label: 'routes.ts' },
]

const s = stylex.create({ column: { width: 360, maxWidth: '100%' } })

export default function TokenInputSelectFirst() {
	return (
		<div {...stylex.attrs(s.column)}>
			<TokenInput
				defaultValue={draft}
				tokenDeletion="select"
				tokenIcon={(token) => (token.type === 'file' ? IconFile : undefined)}
			>
				<TokenInputEditor aria-label="Prompt" />
			</TokenInput>
		</div>
	)
}
