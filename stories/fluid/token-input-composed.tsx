import { tokenInputStyle } from '@celados/glaze/stylex/token-input'
import {
	TokenInput as GlazeTokenInput,
	TokenInputEditor as GlazeTokenInputEditor,
} from '@celados/glaze/token-input'
import {
	TokenInput,
	TokenInputEditor,
	TokenInputToken,
	TokenInputTokenRemove,
	type TokenInputValue,
} from '@ui-sdk/solid/token-input'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": a TokenInput from `primitives/token-input` and
// `stylex/token-input` only, beside the pre-bound one
// (tests/storybook/token-input.spec.ts).

const draft: TokenInputValue = [
	'Tag ',
	{ type: 'tag', value: 'bug', label: 'bug' },
	' and ',
	{ type: 'tag', value: 'ui', label: 'ui' },
]

function ComposedTags() {
	const look = tokenInputStyle()
	return (
		<TokenInput
			defaultValue={draft}
			renderToken={(token) => (
				<TokenInputToken {...look.token()}>
					<span {...look.tokenText()}>{token.label}</span>
					<TokenInputTokenRemove {...look.remove()}>
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
							{...look.removeIcon()}
						>
							<path d="M18 6 6 18" />
							<path d="m6 6 12 12" />
						</svg>
					</TokenInputTokenRemove>
				</TokenInputToken>
			)}
		>
			<TokenInputEditor aria-label="Composed tags" {...look.editor()} />
		</TokenInput>
	)
}

export function TokenInputComposedLayers() {
	return (
		<DemoColumn width={360}>
			<ComposedTags />
			<GlazeTokenInput defaultValue={draft}>
				<GlazeTokenInputEditor aria-label="Pre-bound tags" />
			</GlazeTokenInput>
		</DemoColumn>
	)
}
