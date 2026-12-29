import {
	TokenInput,
	TokenInputEditor,
} from '../../../../src/components/token-input'

export const claim = '[data-slot="token-input-editor"]'

export function Fixture() {
	return (
		<TokenInput
			defaultValue={['Ask ', { type: 'mention', value: 'ines', label: 'Inès' }]}
		>
			<TokenInputEditor aria-label="Server message" />
		</TokenInput>
	)
}
