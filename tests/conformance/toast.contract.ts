import { runContract, type Contract, type Target } from './contract'

// Toast, from UI SDK's Toast page
// (node_modules/@ui-sdk/solid/docs/components/toast.md, "Keyboard" and
// "Accessibility") and the WAI-ARIA landmark rules for a labelled region. APG
// has no toast pattern and `checkPattern` none: scenarios only.

const docs = 'UI SDK toast.md'

const invite: Target = { role: 'button', name: 'Invite' }
const region: Target = { role: 'region', name: 'Notifications' }
const toast: Target = { role: 'listitem', name: 'Invite sent' }
const dismiss: Target = { role: 'button', name: 'Dismiss' }

const fixture = 'fluid-toast--close-button'

export const toastContract: Contract = {
	component: 'Toast',
	scenarios: [
		{
			name: 'the region is a landmark named Notifications that announces its hotkey',
			source: `${docs}: the region is a labelled landmark with aria-keyshortcuts`,
			story: fixture,
			steps: [
				{ click: invite },
				{
					expect: {
						target: region,
						presence: 'visible',
						aria: { 'aria-keyshortcuts': 'F6' },
					},
				},
				{ expect: { target: toast, presence: 'visible' } },
			],
		},
		{
			name: 'F6 moves focus to the newest toast; Tab reaches its close button',
			source: `${docs}: F6 focuses the region's newest toast`,
			story: fixture,
			steps: [
				{ click: invite },
				{ press: 'F6' },
				{ expect: { target: toast, focused: true } },
				{ press: 'Tab' },
				{ expect: { target: dismiss, focused: true } },
			],
		},
		{
			name: 'Escape on a focused toast dismisses it and returns focus',
			source: `${docs}: Escape dismisses the focused toast; focus goes back where it was`,
			story: fixture,
			steps: [
				{ click: invite },
				{ press: 'F6' },
				{ press: 'Escape' },
				{ expect: { target: toast, presence: 'unmounted' } },
				{ expect: { target: invite, focused: true } },
			],
		},
	],
}

runContract(toastContract)
