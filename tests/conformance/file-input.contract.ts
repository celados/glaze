import { runContract, type Contract } from './contract'

// File Input, from UI SDK's File Input page
// (node_modules/@ui-sdk/solid/docs/components/file-input.md, "Accessibility",
// "File List" and "Tested Behavior"). No WAI-ARIA pattern covers a file
// input; the trigger is a button. The list's arrows and Delete are in
// tests/storybook/file-input.spec.ts: a list item has no name to target here.

const docs = 'UI SDK file-input.md'
const story = (name: string) => `fluid-file-input--${name}`

export const fileInputContract: Contract = {
	component: 'FileInput',
	scenarios: [
		{
			name: 'the browse button is a tab stop; Tab skips the native input to the list',
			source: `${docs}: Accessibility (The picker; the input stays out of the tab order)`,
			story: story('with-files'),
			steps: [
				{ focus: { role: 'button', name: 'Browse files' } },
				{ press: 'Tab' },
				{
					expect: {
						target: { role: 'button', name: 'Browse files' },
						focused: false,
					},
				},
				{
					expect: {
						target: { role: 'list', name: 'Files' },
						presence: 'visible',
					},
				},
			],
		},
		{
			name: 'remove buttons are named for their file and stay out of the tab order',
			source: `${docs}: File List`,
			story: story('with-files'),
			steps: [
				{
					expect: {
						target: { role: 'button', name: 'Remove notes.txt' },
						aria: { tabindex: '-1' },
					},
				},
			],
		},
		{
			name: 'disabled: the browse button is disabled',
			source: `${docs}: API Reference (disabled)`,
			story: story('disabled'),
			steps: [
				{
					expect: {
						target: { role: 'button', name: 'Browse files' },
						disabled: true,
					},
				},
			],
		},
	],
}

runContract(fileInputContract)
