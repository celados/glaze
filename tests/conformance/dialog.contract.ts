import { runContract, type Contract, type Target } from './contract'

// Dialog, from the WAI-ARIA APG modal dialog pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and UI SDK's Dialog
// page (node_modules/@ui-sdk/solid/docs/components/dialog.md, "Keyboard" and
// "Tested Behavior"). Not recorded from the old implementation. Motion rows
// sample frames at the 5× `tempo` global.

const apg = 'APG dialog (modal)'
const docs = 'UI SDK dialog.md'

const share: Target = { role: 'button', name: 'Share' }
const shareDialog: Target = { role: 'dialog', name: 'Share this file' }
const link: Target = { role: 'textbox', name: 'Link' }
const cancel: Target = { role: 'button', name: 'Cancel' }
const done: Target = { role: 'button', name: 'Done' }
/** DialogContent's built-in ✕ (`closeButton`, after the body in tab order). */
const close: Target = { role: 'button', name: 'Close' }
const settings: Target = { role: 'button', name: 'Settings' }
const advanced: Target = { role: 'button', name: 'Advanced' }

const fixture = 'fluid-dialog--basic'
const content = '[data-slot="dialog-content"]'
const slow = { tempo: '5' }
/** The panel's hidden pose (src/styles/dialog.stylex.ts). */
const hiddenScale = 0.97

export const dialogContract: Contract = {
	component: 'Dialog',
	popup: { content },
	pattern: {
		name: 'dialog',
		stories: [
			{
				story: fixture,
				setup: [{ click: share }],
				root: content,
				focus: link,
			},
			{
				story: 'fluid-dialog--presentation',
				args: { presentation: 'sheet' },
				setup: [{ click: { role: 'button', name: 'Add reminder' } }],
				root: content,
				focus: { role: 'textbox', name: 'Remind me to' },
			},
		],
	},
	scenarios: [
		{
			name: 'a click on the trigger opens it, named, described and modal, with focus on the first field',
			source: `${apg}: focus moves into the dialog, aria-modal; ${docs}: initialFocus auto`,
			story: fixture,
			steps: [
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{ click: share },
				{
					expect: {
						target: shareDialog,
						presence: 'visible',
						description: 'Anyone with the link can view it.',
						aria: { 'aria-modal': 'true' },
					},
				},
				{ expect: { target: link, focused: true } },
				{ expect: { target: share, aria: { 'aria-haspopup': 'dialog' } } },
			],
		},
		{
			name: 'Enter on the trigger opens it',
			source: 'APG button: Enter activates',
			story: fixture,
			steps: [
				{ focus: share },
				{ press: 'Enter' },
				{ expect: { target: shareDialog, presence: 'visible' } },
				{ expect: { target: link, focused: true } },
			],
		},
		{
			name: 'Tab and Shift+Tab wrap inside the modal dialog',
			source: `${apg}: Tab and Shift+Tab stay inside the dialog`,
			story: fixture,
			setup: [{ click: share }, { settle: true }],
			steps: [
				{ press: 'Tab' },
				{ expect: { target: cancel, focused: true } },
				{ press: 'Tab' },
				{ expect: { target: done, focused: true } },
				{ press: 'Tab' },
				{ expect: { target: close, focused: true } },
				{ press: 'Tab' },
				{ expect: { target: link, focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: close, focused: true } },
			],
		},
		{
			name: 'Escape closes it and returns focus to the trigger',
			source: `${apg}: Escape closes; focus returns to the invoking element`,
			story: fixture,
			setup: [{ click: share }, { settle: true }],
			steps: [
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{ expect: { target: share, focused: true } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'a press on the backdrop closes it',
			source: `${docs}: an outside press closes a dismissible dialog`,
			story: fixture,
			setup: [{ click: share }, { settle: true }],
			steps: [
				{ clickOutside: true },
				{ settle: true },
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'a Close part closes it and returns focus to the trigger',
			source: `${apg}: a close button; ${docs}: DialogClose`,
			story: fixture,
			setup: [{ click: share }, { settle: true }],
			steps: [
				{ click: done },
				{ settle: true },
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{ expect: { target: share, focused: true } },
			],
		},
		{
			name: 'nested: Escape closes only the inner dialog',
			source: `${docs}: nested dialogs, Escape closes the top one`,
			story: 'fluid-dialog--nested',
			setup: [
				{ click: settings },
				{ settle: true },
				{ click: advanced },
				{ settle: true },
			],
			steps: [
				{ press: 'Escape' },
				{ settle: true },
				{
					expect: {
						target: { role: 'dialog', name: 'Advanced settings' },
						presence: 'unmounted',
					},
				},
				{
					expect: {
						target: { role: 'dialog', name: 'Settings' },
						presence: 'visible',
					},
				},
				{ expect: { target: advanced, focused: true } },
			],
		},
		{
			name: 'Escape: the exit plays fully before the panel leaves',
			source: `${docs}: stays mounted until the exit transition finishes`,
			story: fixture,
			globals: slow,
			setup: [{ click: share }, { settle: true }],
			steps: [
				{ sample: true },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { motion: { exitPlayed: { minFrames: 4, hiddenScale } } } },
				{ expect: { target: share, focused: true } },
			],
		},
		{
			name: 'close during enter: the exit takes over from the current pose',
			source: 'plan §7.4 Motion: closing mid-enter',
			story: fixture,
			globals: slow,
			steps: [
				{ sample: true },
				{ click: share },
				{ midFlight: 'enter' },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{ expect: { motion: { exitTookOver: true } } },
				{ expect: { inertFree: true } },
			],
		},
	],
}

runContract(dialogContract)
