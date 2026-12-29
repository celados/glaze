import { runContract, type Contract, type Target } from './contract'

// Field, from UI SDK's Field page (node_modules/@ui-sdk/solid/docs/components/
// field.md, "Accessibility", "Validation", "Errors from Your Code", "Required
// and Disabled", "Controls") and HTML's native labelling and constraint
// validation. A field has no APG pattern of its own; the Switch inside one is
// checked against the APG switch pattern.

const docs = 'UI SDK field.md'

const email: Target = { role: 'textbox', name: 'Email' }
const website: Target = { role: 'textbox', name: 'Website' }
const workspace: Target = { role: 'textbox', name: 'Workspace' }
const project: Target = { role: 'textbox', name: 'Project name' }
const handle: Target = { role: 'textbox', name: 'Handle' }
const mfa: Target = { role: 'switch', name: 'Two-factor authentication' }
const visibility: Target = { role: 'combobox', name: 'Visibility' }
const company: Target = { role: 'textbox', name: 'Company' }
const save: Target = { role: 'button', name: 'Save' }
const reset: Target = { role: 'button', name: 'Reset' }

const parts = 'fluid-field--parts'
const validation = 'fluid-field--validation'
const controls = 'fluid-field--with-controls'

export const fieldContract: Contract = {
	component: 'Field',
	pattern: {
		name: 'switch',
		stories: [{ story: controls, root: '[data-slot="switch"]' }],
	},
	scenarios: [
		{
			name: 'the label names the control and the description describes it',
			source: `${docs}: Accessibility, Labelling`,
			story: parts,
			steps: [
				{
					expect: {
						target: email,
						description: 'We only use it for receipts.',
						aria: { 'aria-invalid': null },
					},
				},
			],
		},
		{
			name: 'clicking the label of a text field focuses it',
			source: `${docs}: Accessibility, Labelling`,
			story: parts,
			steps: [
				{ click: { text: 'Email' } },
				{ expect: { target: email, focused: true } },
			],
		},
		{
			name: 'a required mark is not part of the name',
			source: `${docs}: Required and Disabled`,
			story: parts,
			steps: [{ expect: { target: project, aria: { 'aria-invalid': null } } }],
		},
		{
			name: 'a disabled field disables its control; Tab moves between the enabled ones',
			source: `${docs}: Required and Disabled`,
			story: parts,
			steps: [
				{ expect: { target: workspace, disabled: true } },
				{ focus: email },
				{ press: 'Tab' },
				{ expect: { target: project, focused: true } },
			],
		},
		{
			name: 'errors stay hidden until a submit, which focuses the first invalid control',
			source: `${docs}: Validation`,
			story: validation,
			steps: [
				{
					expect: {
						target: email,
						aria: { 'aria-invalid': null },
						description: "We'll send you a confirmation link.",
					},
				},
				{ click: save },
				{
					expect: {
						target: email,
						focused: true,
						aria: { 'aria-invalid': 'true' },
						description:
							"We'll send you a confirmation link. Enter your email address.",
					},
				},
				{ expect: { target: website, aria: { 'aria-invalid': 'true' } } },
			],
		},
		{
			name: 'once shown, errors follow the value: a validity key picks the message, a valid value clears it',
			source: `${docs}: Validation`,
			story: validation,
			steps: [
				{ click: save },
				{ type: 'hollis' },
				{
					expect: {
						target: email,
						aria: { 'aria-invalid': 'true' },
						description:
							"We'll send you a confirmation link. Enter an email address like hollis@example.com.",
					},
				},
				{ type: '@example.com' },
				{
					expect: {
						target: email,
						aria: { 'aria-invalid': null },
						description: "We'll send you a confirmation link.",
					},
				},
			],
		},
		{
			name: 'a form reset hides the errors again',
			source: `${docs}: Forms`,
			story: validation,
			steps: [
				{ click: save },
				{ expect: { target: website, aria: { 'aria-invalid': 'true' } } },
				{ click: reset },
				{ expect: { target: website, aria: { 'aria-invalid': null } } },
				{ expect: { target: email, aria: { 'aria-invalid': null } } },
			],
		},
		{
			name: 'a field marked invalid shows its error right away; clearing it returns to the browser',
			source: `${docs}: Errors from Your Code`,
			story: 'fluid-field--server-error',
			steps: [
				{
					expect: {
						target: handle,
						aria: { 'aria-invalid': 'true' },
						description: 'That handle is taken.',
					},
				},
				{ focus: handle },
				{ press: 'End' },
				{ type: 'x' },
				{
					expect: {
						target: handle,
						aria: { 'aria-invalid': null },
						value: 'adax',
					},
				},
			],
		},
		{
			name: 'a Switch in a field: the label names it, the description describes it, the label toggles it',
			source: `${docs}: Controls`,
			story: controls,
			steps: [
				{
					expect: {
						target: mfa,
						aria: { 'aria-checked': 'false' },
						description: 'Ask for a code when you sign in.',
					},
				},
				{ click: { text: 'Two-factor authentication' } },
				{ expect: { target: mfa, aria: { 'aria-checked': 'true' } } },
				{ focus: mfa },
				{ press: 'Space' },
				{ expect: { target: mfa, aria: { 'aria-checked': 'false' } } },
			],
		},
		{
			name: 'a Select in a field: the label names the trigger and its list, the description describes it',
			source: `${docs}: Controls; UI SDK select.md`,
			story: controls,
			steps: [
				{
					expect: {
						target: visibility,
						description: 'Who can see the project.',
					},
				},
				{ focus: visibility },
				{ press: 'Enter' },
				{
					expect: {
						target: { role: 'listbox', name: 'Visibility' },
						presence: 'visible',
					},
				},
			],
		},
		{
			name: 'the field’s invalid and disabled reach a Switch and a Select',
			source: `${docs}: Required and Disabled; Errors from Your Code`,
			story: controls,
			args: { invalid: 'true' },
			steps: [
				{
					expect: {
						target: mfa,
						aria: { 'aria-invalid': 'true' },
						description:
							'Ask for a code when you sign in. Required by your workspace.',
					},
				},
				{
					expect: {
						target: visibility,
						aria: { 'aria-invalid': 'true' },
						description: 'Who can see the project. Pick who can see it.',
					},
				},
			],
		},
		{
			name: 'a disabled field disables a Switch and a Select',
			source: `${docs}: Required and Disabled`,
			story: controls,
			args: { disabled: 'true' },
			steps: [
				{ expect: { target: mfa, disabled: true } },
				{ expect: { target: visibility, disabled: true } },
			],
		},
		{
			name: 'a disabled fieldset disables the field inside; enabling it restores the control',
			source: `${docs}: Disabled Field Sets`,
			story: 'fluid-field--in-fieldset',
			steps: [
				{ expect: { target: company, disabled: true } },
				{ click: { role: 'button', name: 'Enable billing' } },
				{ expect: { target: company, disabled: false } },
			],
		},
	],
}

runContract(fieldContract)
