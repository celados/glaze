import { runContract, type Contract, type Step, type Target } from './contract'

// Drawer, from the WAI-ARIA APG modal dialog pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and UI SDK's Drawer
// page (node_modules/@ui-sdk/solid/docs/components/drawer.md, "Keyboard").
// Not recorded from the old implementation.

const apg = 'APG dialog (modal)'
const docs = 'UI SDK drawer.md'

const filters: Target = { role: 'button', name: 'Filters' }
const sheet: Target = { role: 'dialog', name: 'Filters' }
const done: Target = { role: 'button', name: 'Done' }

const fixture = 'fluid-drawer--default'
const content = '[data-slot="drawer-content"]'

// The backdrop can precede the lazy sheet on first open (vercel-labs/ui#2374):
// until focus enters it, neither Escape nor an outside press reaches its
// dismiss layer. Dismissal scenarios start from a sheet that holds focus.
const opened: Step[] = [
	{ click: filters },
	{ expect: { target: { role: 'button', name: 'Resize' }, focused: true } },
	{ settle: true },
]

export const drawerContract: Contract = {
	component: 'Drawer',
	popup: { content },
	pattern: {
		name: 'dialog',
		stories: [{ story: fixture, setup: [{ click: filters }], root: content }],
	},
	scenarios: [
		{
			name: 'the trigger opens a modal sheet, named and described',
			source: `${apg}: aria-modal, focus moves into the dialog; ${docs}`,
			story: fixture,
			steps: [
				{ focus: filters },
				{ press: 'Enter' },
				{
					expect: {
						target: sheet,
						presence: 'visible',
						aria: { 'aria-modal': 'true' },
						description: 'Narrow down the results.',
					},
				},
			],
		},
		{
			name: 'Escape closes it and returns focus to the trigger',
			source: `${apg}: Escape closes; focus returns to the invoking element`,
			story: fixture,
			setup: opened,
			steps: [
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: sheet, presence: 'unmounted' } },
				{ expect: { target: filters, focused: true } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'a press outside the sheet closes it',
			source: `${docs}: an outside press closes a dismissible drawer`,
			story: fixture,
			setup: opened,
			steps: [
				{ clickOutside: true },
				{ settle: true },
				{ expect: { target: sheet, presence: 'unmounted' } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'a Close part closes it and returns focus',
			source: `${docs}: DrawerClose`,
			story: fixture,
			setup: [{ click: filters }, { settle: true }],
			steps: [
				{ click: done },
				{ settle: true },
				{ expect: { target: sheet, presence: 'unmounted' } },
				{ expect: { target: filters, focused: true } },
			],
		},
		{
			name: 'dismissible={false}: Escape and an outside press leave it open',
			source: `${docs}: dismissible false`,
			story: 'fluid-drawer--no-dismiss',
			setup: [
				{ click: { role: 'button', name: 'Checkout' } },
				{ settle: true },
			],
			steps: [
				{ press: 'Escape' },
				{ clickOutside: true },
				{ settle: true },
				{
					expect: {
						target: { role: 'dialog', name: 'Checkout' },
						presence: 'visible',
					},
				},
			],
		},
	],
}

runContract(drawerContract)
