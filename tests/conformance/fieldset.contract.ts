import { runContract, type Contract } from './contract'

// Field Set, from HTML's `<fieldset>` and `<legend>` (a group named by its
// legend) and UI SDK's Field page (node_modules/@ui-sdk/solid/docs/components/
// field.md, "Field Sets", "Groups in a Field Set" and "Tested Behavior").

const html = 'HTML fieldset / legend'
const docs = 'UI SDK field.md'
const story = (name: string) => `fluid-fieldset--${name}`

export const fieldsetContract: Contract = {
	component: 'FieldSet',
	scenarios: [
		{
			name: 'a group named by its legend and described by its description',
			source: `${html}; ${docs}: Field Sets`,
			story: story('default'),
			steps: [
				{
					expect: {
						target: { role: 'group', name: 'Address' },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: { role: 'textbox', name: 'Street address' },
						presence: 'visible',
					},
				},
			],
		},
		{
			name: 'disabled: every control inside is disabled; one outside is not',
			source: `${html} disabled; ${docs}: Disabled Field Sets`,
			story: story('disabled'),
			steps: [
				{
					expect: {
						target: { role: 'textbox', name: 'Street address' },
						disabled: true,
					},
				},
				{
					expect: {
						target: { role: 'checkbox', name: 'Billing same as shipping' },
						disabled: false,
					},
				},
				{ click: { role: 'checkbox', name: 'Billing same as shipping' } },
				{
					expect: {
						target: { role: 'textbox', name: 'Street address' },
						disabled: false,
					},
				},
			],
		},
		{
			name: 'the legend names the checkbox group inside',
			source: `${docs}: Groups in a Field Set`,
			story: story('nested'),
			steps: [
				{
					expect: {
						target: { role: 'group', name: 'Notifications', nth: 1 },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: { role: 'checkbox', name: 'Mentions' },
						aria: { 'aria-checked': 'true' },
					},
				},
			],
		},
	],
}

runContract(fieldsetContract)
