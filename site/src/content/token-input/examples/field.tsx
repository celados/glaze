import { Field, FieldLabel } from '@celados/glaze/field'
import { IconFile } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import {
	createTokenInputController,
	TokenInput,
	TokenInputEditor,
} from '@celados/glaze/token-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 360,
		maxWidth: '100%',
	},
	row: { display: 'flex', gap: 8 },
})

export default function TokenInputField() {
	const input = createTokenInputController()
	return (
		<div {...stylex.attrs(s.column)}>
			<Field name="prompt">
				<FieldLabel>Prompt</FieldLabel>
				<TokenInput
					controller={input}
					tokenIcon={(token) => (token.type === 'file' ? IconFile : undefined)}
				>
					<TokenInputEditor placeholder="Describe the change…" />
				</TokenInput>
			</Field>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() =>
						input.insert(
							{ type: 'file', value: 'README.md', label: 'README.md' },
							{ at: 'end' },
						)
					}
				>
					Attach README.md
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => input.clear()}
				>
					Clear
				</button>
			</div>
		</div>
	)
}
