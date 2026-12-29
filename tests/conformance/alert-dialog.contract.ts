import { runContract, type Contract, type Target } from './contract'

// AlertDialog, from the WAI-ARIA APG alert dialog pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/) and UI SDK's
// AlertDialog page (node_modules/@ui-sdk/solid/docs/components/alert-dialog.md).
// Not recorded from the old implementation.

const apg = 'APG alert dialog'
const docs = 'UI SDK alert-dialog.md'

const trigger: Target = { role: 'button', name: 'Delete project' }
const alert: Target = { role: 'alertdialog', name: 'Delete this project?' }
const cancel: Target = { role: 'button', name: 'Cancel' }
const confirm: Target = { role: 'button', name: 'Delete' }

const fixture = 'fluid-alert-dialog--basic'
const content = '[data-slot="alert-dialog-content"]'

export const alertDialogContract: Contract = {
	component: 'AlertDialog',
	popup: { content },
	pattern: {
		name: 'alertdialog',
		stories: [
			{
				story: fixture,
				setup: [{ click: trigger }],
				root: content,
				focus: cancel,
			},
		],
	},
	scenarios: [
		{
			name: 'it opens as a modal alertdialog, named and described, with focus on the least destructive answer',
			source: `${apg}: role alertdialog, aria-modal, focus on the least destructive action; ${docs}: Cancel takes focus`,
			story: fixture,
			steps: [
				{ click: trigger },
				{
					expect: {
						target: alert,
						presence: 'visible',
						aria: { 'aria-modal': 'true' },
						description:
							'This deletes the project, its files and its history for everyone.',
					},
				},
				{ expect: { target: cancel, focused: true } },
			],
		},
		{
			name: 'Tab wraps between the answers',
			source: `${apg}: Tab and Shift+Tab stay inside`,
			story: fixture,
			setup: [{ click: trigger }, { settle: true }],
			steps: [
				{ press: 'Tab' },
				{ expect: { target: confirm, focused: true } },
				{ press: 'Tab' },
				{ expect: { target: cancel, focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: confirm, focused: true } },
			],
		},
		{
			name: 'an outside press does not close it',
			source: `${docs}: an outside press never closes an alert dialog`,
			story: fixture,
			setup: [{ click: trigger }, { settle: true }],
			steps: [
				{ clickOutside: true },
				{ settle: true },
				{ expect: { target: alert, presence: 'visible' } },
			],
		},
		{
			name: 'Escape closes it as a cancel and returns focus',
			source: `${apg}: Escape closes; ${docs}: reason escape-key`,
			story: fixture,
			setup: [{ click: trigger }, { settle: true }],
			steps: [
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: alert, presence: 'unmounted' } },
				{ expect: { target: trigger, focused: true } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'the confirming answer closes it and returns focus to the trigger',
			source: `${docs}: AlertDialogClose with a value`,
			story: fixture,
			setup: [{ click: trigger }, { settle: true }],
			steps: [
				{ click: confirm },
				{ settle: true },
				{ expect: { target: alert, presence: 'unmounted' } },
				{ expect: { target: trigger, focused: true } },
			],
		},
	],
}

runContract(alertDialogContract)
