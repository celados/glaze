import { runContract, type Contract, type Target } from './contract'

// Select, from the WAI-ARIA APG select-only combobox
// (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)
// and listbox patterns, and UI SDK's Select page
// (node_modules/@ui-sdk/solid/docs/components/select.md, "Keyboard" and
// "Tested Behavior"). Not recorded from the old implementation. UI SDK moves
// real focus to the highlighted option (no aria-activedescendant), so focus
// expectations name the option.
//
// Two patterns apply: `combobox` to the closed trigger and `listbox` to the
// open list. The shared runner takes one pattern per contract, so the list's
// check is a second contract (`selectListContract`; components/select.md "Gaps").

const apg = 'APG select-only combobox'
const docs = 'UI SDK select.md'

// The open list carries the trigger's name on every naming route (APG listbox:
// a listbox has an accessible name; UI SDK 0.1.0-beta.7 names it from the
// trigger, vercel-labs/ui#527). Closed, the list is hidden and unnamed, so a
// closed select is asserted on the trigger's aria-expanded.
const action: Target = { role: 'combobox', name: 'Action' }
const actions: Target = { role: 'listbox', name: 'Action' }
const option = (name: string): Target => ({ role: 'option', name })
const fruit: Target = { role: 'combobox', name: 'Fruit' }
const fruitList: Target = { role: 'listbox', name: 'Fruit' }
const fruits: Target = { role: 'combobox', name: 'Fruits' }
const fruitsList: Target = { role: 'listbox', name: 'Fruits' }

const fixture = 'fluid-select--fixture'
const empty = 'fluid-select--controller'
const content = '[data-slot="select-content"]'
const slow = { tempo: '5' }

// UI SDK's Select moves real focus to the options (its docs: "Arrow keys move
// focus through the items"), where the APG select-only combobox keeps focus on
// the combobox with aria-activedescendant: an accepted upstream deviation
// (docs/ui-sdk-migration/decisions.md, "Upstream behavior deviations
// (accepted)"), so the checker's combobox rule is a known problem here,
// reproduced again on 0.1.0-beta.26; the documented behavior has its own
// scenarios below. The listbox check passes plainly since 0.1.0-beta.7
// (vercel-labs/ui#513).
const realFocus = {
	rule: /^- button(#[\w-]+)?\[role=combobox\]: ArrowDown moved DOM focus to div(#[\w-]+)?\[role=option\]; it stays on the combobox, with aria-activedescendant naming the option \(APG combobox\)\.$/,
	uiSdk: '0.1.0-beta.26',
	reason:
		"accepted upstream deviation: UI SDK's Select moves real focus to the options where the APG combobox uses aria-activedescendant (docs/ui-sdk-migration/decisions.md)",
}

export const selectContract: Contract = {
	component: 'Select',
	popup: { content: `${content}:not([hidden])` },
	pattern: {
		name: 'combobox',
		stories: [
			{
				story: fixture,
				root: '[data-slot="select-trigger"]',
				known: realFocus,
			},
			{ story: empty, root: '[data-slot="select-trigger"]', known: realFocus },
		],
	},
	scenarios: [
		{
			name: 'the trigger is a combobox named by its label, showing the chosen label, collapsed',
			source: `${apg}: role combobox, aria-expanded, aria-haspopup listbox; ${docs}: a default value shows its label`,
			story: fixture,
			steps: [
				{
					expect: {
						target: action,
						aria: {
							'aria-expanded': 'false',
							'aria-haspopup': 'listbox',
						},
					},
				},
				{ expect: { target: actions, presence: 'unmounted' } },
			],
		},
		{
			name: 'a click opens the list and focuses the chosen option; it points to the list',
			source: `${docs}: click opens the list; opening with a selected item focuses it; points to the list it controls while open`,
			story: fixture,
			steps: [
				{ click: action },
				{ expect: { target: actions, presence: 'visible' } },
				{
					expect: {
						target: action,
						aria: { 'aria-expanded': 'true' },
						controls: actions,
					},
				},
				{
					expect: {
						target: option('Duplicate'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		...(['Enter', 'Space', 'ArrowDown'] as const).map((key) => ({
			name: `${key} on the empty trigger opens the list and focuses the first option`,
			source: `${apg}: ${key} opens the listbox; ${docs}: ${key} opens the list and focuses the first item`,
			story: empty,
			steps: [
				{ focus: fruit },
				{ press: key },
				{ expect: { target: fruitList, presence: 'visible' as const } },
				{ expect: { target: option('Apple'), focused: true } },
			],
		})),
		{
			name: 'arrow keys move focus, skip the disabled option; Home and End reach the ends',
			source: `${apg}: Down / Up Arrow, Home, End; ${docs}: arrow keys skip disabled items`,
			story: fixture,
			setup: [{ focus: action }, { press: 'Enter' }],
			steps: [
				{ expect: { target: option('Duplicate'), focused: true } },
				{ press: 'ArrowDown' },
				{ expect: { target: option('Copy link'), focused: true } },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: option('Settings'),
						focused: true,
					},
				},
				{
					expect: {
						target: option('Archive'),
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'Home' },
				{ expect: { target: option('Edit'), focused: true } },
				{ press: 'End' },
				{ expect: { target: option('Settings'), focused: true } },
				{ press: 'ArrowUp' },
				{ expect: { target: option('Copy link'), focused: true } },
			],
		},
		{
			name: 'typing in the open list focuses the next option that starts with the text',
			source: `${apg}: type-ahead; ${docs}: typing focuses the next item that starts with the text`,
			story: fixture,
			setup: [{ focus: action }, { press: 'Enter' }],
			steps: [
				{ type: 's' },
				{ expect: { target: option('Settings'), focused: true } },
			],
		},
		{
			name: 'Enter chooses the focused option, closes and returns focus to the trigger',
			source: `${apg}: Enter selects and closes; ${docs}: Enter chooses the focused item, closes and returns focus`,
			story: fixture,
			setup: [{ focus: action }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'ArrowDown' },
				{ press: 'Enter' },
				{ settle: true },
				{ expect: { target: action, aria: { 'aria-expanded': 'false' } } },
				{
					expect: {
						target: action,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ press: 'Enter' },
				{
					expect: {
						target: option('Copy link'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'Space chooses the focused option',
			source: `${docs}: Space chooses the focused item`,
			story: fixture,
			setup: [{ focus: action }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'ArrowUp' },
				{ press: 'Space' },
				{ settle: true },
				{ expect: { target: action, focused: true } },
				{ press: 'Enter' },
				{
					expect: {
						target: option('Edit'),
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'Alt+ArrowUp chooses the focused option and closes',
			source: `${apg}: Alt + Up Arrow selects and closes; ${docs}: Alt+ArrowUp chooses the focused item and closes`,
			story: fixture,
			setup: [{ focus: action }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'End' },
				{ press: 'Alt+ArrowUp' },
				{ settle: true },
				{ expect: { target: action, aria: { 'aria-expanded': 'false' } } },
				{ expect: { target: action, focused: true } },
				{ press: 'Enter' },
				{
					expect: {
						target: option('Settings'),
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'Escape closes without choosing and returns focus to the trigger',
			source: `${apg}: Escape closes; ${docs}: Escape closes without choosing`,
			story: fixture,
			setup: [{ focus: action }, { press: 'Enter' }, { settle: true }],
			steps: [
				{ press: 'ArrowDown' },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: action, aria: { 'aria-expanded': 'false' } } },
				{ expect: { target: action, focused: true } },
				{ press: 'Enter' },
				{
					expect: {
						target: option('Duplicate'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'typing on the closed trigger selects the next match without opening',
			source: `${apg}: type-ahead on the combobox; ${docs}: typing on the closed trigger selects like a native select, skipping disabled items`,
			story: empty,
			steps: [
				{ focus: fruit },
				{ type: 'm' },
				{ expect: { target: fruit, aria: { 'aria-expanded': 'false' } } },
				{ expect: { target: fruit, focused: true } },
				{ press: 'Enter' },
				{
					expect: {
						target: option('Mango'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'an outside press closes without choosing',
			source: `${docs}: clicking outside closes without choosing`,
			story: fixture,
			setup: [{ click: action }, { settle: true }],
			steps: [
				{ clickOutside: true },
				{ settle: true },
				{ expect: { target: action, aria: { 'aria-expanded': 'false' } } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'multiple: choosing toggles options and keeps the list open',
			source: `${docs}: Multiple, choosing toggles items and keeps the list open`,
			story: 'fluid-select--multiple',
			setup: [{ click: fruits }, { settle: true }],
			steps: [
				{
					expect: {
						target: fruitsList,
						aria: { 'aria-multiselectable': 'true' },
					},
				},
				{ click: option('Cherry') },
				{
					expect: {
						target: option('Cherry'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{
					expect: {
						target: option('Apple'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{
					expect: {
						target: fruitsList,
						presence: 'visible',
					},
				},
			],
		},
		// One scenario per naming route: the open list has the trigger's name.
		{
			name: 'naming: a trigger named by aria-label names its list the same',
			source: `APG listbox: the listbox has an accessible name; ${docs}: name the trigger with aria-label when there is no visible label`,
			story: fixture,
			steps: [
				{ click: action },
				{ expect: { target: actions, presence: 'visible' } },
			],
		},
		{
			name: 'naming: a trigger named by an outside <label for> names its list by that label',
			source:
				'APG listbox: the listbox has an accessible name (aria-labelledby)',
			story: 'fluid-select--form',
			steps: [
				{ click: fruit },
				{ expect: { target: fruitList, presence: 'visible' } },
			],
		},
		{
			name: 'naming: a trigger named by a Field label names its list by that label',
			source:
				'APG listbox: the listbox has an accessible name (aria-labelledby)',
			story: 'fluid-select--in-field',
			steps: [
				{ click: { role: 'combobox', name: 'Visibility' } },
				{
					expect: {
						target: { role: 'listbox', name: 'Visibility' },
						presence: 'visible',
					},
				},
			],
		},
		{
			name: 'a disabled select is not focusable and does not open',
			source: `${docs}: a disabled select can't be opened`,
			story: 'fluid-select--form',
			steps: [
				{
					expect: {
						target: { role: 'combobox', name: 'Locked' },
						disabled: true,
					},
				},
			],
		},
		{
			name: 'Escape: the exit plays fully before the list hides',
			source: `${docs}: Select keeps closing content mounted until its exit animation finishes`,
			story: fixture,
			globals: slow,
			setup: [{ click: action }, { settle: true }],
			steps: [
				{ sample: true },
				{ press: 'Escape' },
				{ settle: true },
				{
					expect: {
						motion: { exitPlayed: { minFrames: 4, hiddenScale: 0.96 } },
					},
				},
				{ expect: { target: action, focused: true } },
			],
		},
		{
			name: 'close during enter: the exit takes over from the current pose',
			source: 'plan §7.4 Motion: closing mid-enter',
			story: fixture,
			globals: slow,
			steps: [
				{ sample: true },
				{ click: action },
				{ midFlight: 'enter' },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: action, aria: { 'aria-expanded': 'false' } } },
				{ expect: { motion: { exitTookOver: true } } },
				{ expect: { inertFree: true } },
			],
		},
		{
			name: 'reopen during exit: the same list comes back, interactive',
			source: 'plan §7.4 Motion: opening mid-exit',
			story: fixture,
			globals: slow,
			setup: [{ click: action }, { settle: true }],
			steps: [
				{ sample: true },
				{ press: 'Escape' },
				{ midFlight: 'exit' },
				{ click: action },
				{ settle: true },
				{ expect: { target: actions, presence: 'visible' } },
				{ expect: { motion: { stayedShown: true } } },
				{
					expect: {
						target: action,
						aria: { 'aria-expanded': 'true' },
						controls: actions,
					},
				},
				{ expect: { target: option('Duplicate'), focused: true } },
				{ press: 'ArrowDown' },
				{ expect: { target: option('Copy link'), focused: true } },
				{ expect: { inertFree: true } },
			],
		},
	],
}

/** The open list against the APG listbox pattern. */
export const selectListContract: Contract = {
	component: 'Select list',
	popup: { content: `${content}:not([hidden])` },
	pattern: {
		name: 'listbox',
		stories: [
			{
				story: fixture,
				setup: [{ click: action }],
				root: `${content}:not([hidden])`,
				focus: option('Duplicate'),
			},
			{
				story: 'fluid-select--multiple',
				setup: [{ click: fruits }],
				root: `${content}:not([hidden])`,
				focus: option('Apple'),
			},
		],
	},
	scenarios: [],
}

runContract(selectContract)
runContract(selectListContract)
