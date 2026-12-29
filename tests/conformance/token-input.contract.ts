import { runContract, type Contract, type Target } from './contract'

// TokenInput, from UI SDK's TokenInput page
// (node_modules/@ui-sdk/solid/docs/components/token-input.md, "Accessibility"
// and "Keyboard"). checkPattern has no text-box pattern; token deletion is
// read through the editor's text in tests/storybook/token-input.spec.ts.

const docs = 'UI SDK token-input.md'
const editor: Target = { role: 'textbox', name: 'Prompt' }

export const tokenInputContract: Contract = {
	component: 'TokenInput',
	scenarios: [
		{
			name: 'the editor is a named multi-line text box',
			source: `${docs}: the textbox role with aria-multiline`,
			story: 'fluid-token-input--select-before-delete',
			steps: [
				{ expect: { target: editor, aria: { 'aria-multiline': 'true' } } },
			],
		},
	],
}

runContract(tokenInputContract)
