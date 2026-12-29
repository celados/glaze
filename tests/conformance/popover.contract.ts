import { runContract, type Contract, type Target } from './contract'

// Popover, from the WAI-ARIA APG dialog and disclosure patterns
// (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/,
// https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) and UI SDK's Popover
// page (node_modules/@ui-sdk/solid/docs/components/popover.md, "Tested
// Behavior"; docs/popups.md, "Focus"). Not recorded from the old
// implementation. Motion rows sample frames at the 5× `tempo` global, so a
// frame count does not hang on the refresh rate.

const apgDialog = 'APG dialog'
const docs = 'UI SDK popover.md'

const share: Target = { role: 'button', name: 'Share' }
const shareDialog: Target = { role: 'dialog', name: 'Share this file' }
const link: Target = { role: 'textbox', name: 'Link' }
const addComment: Target = { role: 'button', name: 'Add comment' }
const commentDialog: Target = { role: 'dialog', name: 'Add a comment' }
const comment: Target = { role: 'textbox', name: 'Comment' }
const status: Target = { role: 'button', name: 'Set status' }
const statusDialog: Target = { role: 'dialog', name: 'Set a status' }
const toggleOpen: Target = { testId: 'toggle-open' }

const fixture = 'fluid-popover--default'
const modal = 'fluid-popover--modal'
const controlled = 'fluid-popover--controlled'
const slow = { tempo: '5' }
/** The floating pose's scale at rest hidden (src/styles/popup.stylex.ts). */
const hiddenScale = 0.96

export const popoverContract: Contract = {
	component: 'Popover',
	popup: { content: '[data-slot="popover-content"]' },
	pattern: {
		name: 'dialog',
		// `checkPattern(root, 'dialog')` checks the APG modal dialog. It applies
		// where the popover is one: `modal={true}` and a sheet (modal by default).
		// Not to the default non-modal popover, whose focus is meant to leave it
		// (Tab past the last control closes it: the scenarios below), nor to
		// `disclosure` (focus moves into the dialog).
		stories: [
			{
				story: modal,
				args: { modal: 'true' },
				setup: [{ click: addComment }],
				root: '[data-slot="popover-content"]',
				focus: comment,
			},
			{
				story: 'fluid-popover--presentation',
				args: { presentation: 'sheet' },
				setup: [{ click: { role: 'button', name: 'Add reminder' } }],
				root: '[data-slot="popover-content"]',
				focus: { role: 'textbox', name: 'Remind me to' },
			},
			{
				// A focus trap with the page left usable: no aria-modal, and the
				// checker accepts it since UI SDK 0.1.0-beta.7 (vercel-labs/ui#516).
				story: modal,
				args: { modal: 'trap-focus' },
				setup: [{ click: addComment }],
				root: '[data-slot="popover-content"]',
				focus: comment,
			},
		],
	},
	scenarios: [
		{
			name: 'a click on the trigger opens it, named and described, and moves focus to the first field',
			source: `${apgDialog}: focus moves into the dialog; ${docs}: initialFocus auto`,
			story: fixture,
			steps: [
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{ click: share },
				{
					expect: {
						target: shareDialog,
						presence: 'visible',
						description: 'Anyone with the link can view it.',
					},
				},
				{ expect: { target: link, focused: true } },
				{
					expect: {
						target: share,
						aria: { 'aria-expanded': 'true' },
						controls: shareDialog,
					},
				},
			],
		},
		{
			name: 'Enter on the trigger opens it',
			source: 'APG disclosure: Enter activates the button',
			story: fixture,
			steps: [
				{ focus: share },
				{ press: 'Enter' },
				{ expect: { target: shareDialog, presence: 'visible' } },
				{ expect: { target: link, focused: true } },
			],
		},
		{
			name: 'Space on the trigger opens it',
			source: 'APG disclosure: Space activates the button',
			story: fixture,
			steps: [
				{ focus: share },
				{ press: 'Space' },
				{ expect: { target: shareDialog, presence: 'visible' } },
				{ expect: { target: link, focused: true } },
			],
		},
		{
			name: 'Escape closes it and returns focus to the trigger',
			source: `${apgDialog}: Escape closes; focus returns to the invoking element`,
			story: fixture,
			setup: [{ click: share }, { settle: true }],
			steps: [
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{
					expect: {
						target: share,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'Tab past the last control leaves the non-modal popover and closes it',
			source: `${docs}: modal false, focus leaving closes; Tab moves on to the page`,
			story: modal,
			args: { modal: 'false' },
			setup: [{ click: addComment }, { settle: true }],
			steps: [
				{ press: 'Tab' },
				{ press: 'Tab' },
				{ press: 'Tab' },
				{ settle: true },
				{ expect: { target: commentDialog, presence: 'unmounted' } },
				{
					expect: { target: { role: 'button', name: 'After' }, focused: true },
				},
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'Shift+Tab from the first control returns to the trigger',
			source: `${docs}: Shift+Tab from the first element returns focus to the trigger`,
			story: modal,
			args: { modal: 'false' },
			setup: [{ click: addComment }, { settle: true }],
			steps: [
				{ press: 'Shift+Tab' },
				{ expect: { target: addComment, focused: true } },
			],
		},
		{
			name: 'an outside press closes it',
			source: `${docs}: clicking outside closes the popover`,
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
			name: 'the Close part closes it and returns focus to the trigger',
			source: `${apgDialog}: a close button; ${docs}: close-press`,
			story: fixture,
			setup: [{ click: share }, { settle: true }],
			steps: [
				{ click: { role: 'button', name: 'Cancel' } },
				{ settle: true },
				{ expect: { target: shareDialog, presence: 'unmounted' } },
				{ expect: { target: share, focused: true } },
			],
		},
		{
			name: 'open by default: shown, focus left alone',
			source: 'UI SDK popups.md: rendered open moves focus nowhere',
			story: 'fluid-popover--open',
			steps: [
				{ expect: { target: shareDialog, presence: 'visible' } },
				{ expect: { focusOnBody: true } },
			],
		},
		{
			name: 'controlled open set to false from outside: the exit still plays fully',
			source: `S1 (a controlled close fires no onOpenChange); ${docs}: data-ending-style`,
			story: controlled,
			globals: slow,
			setup: [{ click: toggleOpen }, { settle: true }],
			steps: [
				{ sample: true },
				{ click: toggleOpen },
				{ settle: true },
				{ expect: { target: statusDialog, presence: 'unmounted' } },
				{ expect: { motion: { exitPlayed: { minFrames: 4, hiddenScale } } } },
				{ expect: { inertFree: true } },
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
				{ expect: { target: share, focused: true } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'reopen during exit: the same panel comes back, interactive',
			source: 'plan §7.4 Motion: opening mid-exit',
			story: controlled,
			globals: slow,
			setup: [{ click: status }, { settle: true }],
			steps: [
				{ sample: true },
				{ press: 'Escape' },
				{ midFlight: 'exit' },
				{ click: status },
				{ settle: true },
				{ expect: { target: statusDialog, presence: 'visible' } },
				{ expect: { motion: { stayedShown: true } } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'nested: Escape closes only the inner popover',
			source: `${docs}: nested popovers, Escape closes only the nested one`,
			story: 'fluid-popover--nested',
			setup: [
				{ click: { role: 'button', name: 'Settings' } },
				{ settle: true },
				{ click: { role: 'button', name: 'Advanced' } },
				{ settle: true },
			],
			steps: [
				{ press: 'Escape' },
				{ settle: true },
				{
					expect: {
						target: { role: 'dialog', name: 'Advanced' },
						presence: 'unmounted',
					},
				},
				{
					expect: {
						target: { role: 'dialog', name: 'Settings' },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: { role: 'button', name: 'Advanced' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'modal: Tab wraps inside and focus stays in the popover',
			source: `${apgDialog} (modal): Tab and Shift+Tab stay inside; ${docs}: modal true`,
			story: modal,
			args: { modal: 'true' },
			setup: [{ click: addComment }, { settle: true }],
			steps: [
				{ press: 'Tab' },
				{ press: 'Tab' },
				{ press: 'Tab' },
				{ expect: { target: commentDialog, presence: 'visible' } },
				{ expect: { target: comment, focused: true } },
			],
		},
	],
}

runContract(popoverContract)
