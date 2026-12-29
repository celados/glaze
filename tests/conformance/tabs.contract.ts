import { runContract, type Contract, type Target } from './contract'

// Tabs, from the WAI-ARIA APG tabs pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) and UI SDK's Tabs page
// (node_modules/@ui-sdk/solid/docs/components/tabs.md, "Accessibility",
// "Tested Behavior", "Disabled", "Manual Activation", "Loop", "Vertical").
// Where the two differ, UI SDK's documented choice is the contract: a disabled
// tab stays focusable by the arrows (the APG allows either), and Home and End
// are required. Glaze's own choice is the default activation: `manual` for the
// subtle look (FF's tabs select on Enter or Space), `automatic` for underline.
// Every scenario runs left to right and right to left; `InlineStart` /
// `InlineEnd` are the arrows toward the start / end of the line.

const apg = 'APG tabs'
const docs = 'UI SDK tabs.md'

const tab = (name: string): Target => ({ role: 'tab', name })
const panel = (name: string): Target => ({ role: 'tabpanel', name })

const fixture = 'fluid-tabs--fixture'
const underline = 'fluid-tabs--underline-basic'
const root = '[data-slot="tabs"]'

export const tabsContract: Contract = {
	component: 'Tabs',
	directions: ['ltr', 'rtl'],
	pattern: {
		name: 'tabs',
		stories: [
			{ story: fixture, root },
			{ story: 'fluid-tabs--with-icons', root },
			{ story: 'fluid-tabs--active-label', root },
			{ story: underline, root },
			{ story: 'fluid-tabs--vertical-subtle', root },
			{ story: 'fluid-tabs--vertical-underline', root },
			{ story: 'fluid-tabs--disabled', root },
			// Not 'fluid-tabs--keyboard': `loop={false}` is a legitimate UI SDK
			// configuration (the arrows stop at the ends), and the checker's
			// wrapping check assumes the APG's looping arrows; it is excluded as a
			// configuration outside that check, not as a checker defect. Its own
			// scenario covers it (docs/ui-sdk-migration/pitfalls.md).
			{ story: 'fluid-tabs--links-underline', root },
			{ story: 'fluid-tabs--panels-first', root },
			{ story: 'fluid-tabs--underline-manual', root },
			// The story's two sets, each its own root: a horizontal and a vertical
			// tablist under `dir="rtl"`.
			{
				story: 'fluid-tabs--rtl',
				root: `${root}:has([aria-label="RTL horizontal"])`,
			},
			{
				story: 'fluid-tabs--rtl',
				root: `${root}:has([aria-label="RTL vertical"])`,
			},
		],
	},
	scenarios: [
		{
			name: 'a named tablist of tabs; the selected tab controls its panel, which its tab labels',
			source: `${apg}: WAI-ARIA Roles, States, and Properties`,
			story: fixture,
			steps: [
				{
					expect: {
						target: { role: 'tablist', name: 'Account' },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: tab('Overview'),
						aria: { 'aria-selected': 'true' },
						controls: panel('Overview'),
					},
				},
				{
					expect: {
						target: tab('Activity'),
						aria: { 'aria-selected': 'false' },
					},
				},
				{ expect: { target: panel('Overview'), presence: 'visible' } },
				{ expect: { target: panel('Activity'), presence: 'unmounted' } },
			],
		},
		{
			name: 'Tab enters the list at the selected tab and leaves it for the panel; Shift+Tab returns',
			source: `${apg}: Keyboard Interaction (Tab); ${docs}: Tested Behavior`,
			story: 'fluid-tabs--controller',
			steps: [
				{ focus: { role: 'button', name: 'Select none' } },
				{ press: 'Tab' },
				{ expect: { target: tab('Inbox'), focused: true } },
				{ press: 'Tab' },
				{ expect: { target: panel('Inbox'), focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: tab('Inbox'), focused: true } },
			],
		},
		{
			name: 'subtle tabs activate manually: arrows move focus only, Enter and Space select',
			source: `${docs}: Manual Activation; ${apg}: Keyboard Interaction`,
			story: fixture,
			steps: [
				{ focus: tab('Overview') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: tab('Activity'),
						focused: true,
						aria: { 'aria-selected': 'false' },
					},
				},
				{
					expect: {
						target: tab('Overview'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{ press: 'Enter' },
				{
					expect: {
						target: tab('Activity'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: panel('Activity'), presence: 'visible' } },
				{ press: 'InlineEnd' },
				{ press: 'Space' },
				{
					expect: {
						target: tab('Settings'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'underline tabs activate automatically: an arrow moves focus and selects',
			source: `${apg}: Keyboard Interaction (automatic activation)`,
			story: underline,
			steps: [
				{ focus: tab('Overview') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: tab('Tasks'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: panel('Tasks'), presence: 'visible' } },
				{ press: 'InlineStart' },
				{
					expect: {
						target: tab('Overview'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			// The opposite of the subtle look's `activation="automatic"` (the
			// Keyboard story): an explicit `activation` beats the variant's default.
			name: 'underline with activation="manual": arrows move focus only, Enter and Space select',
			source: `${docs}: Manual Activation; ${apg}: Keyboard Interaction`,
			story: 'fluid-tabs--underline-manual',
			steps: [
				{ focus: tab('Overview') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: tab('Tasks'),
						focused: true,
						aria: { 'aria-selected': 'false' },
					},
				},
				{ press: 'InlineEnd' },
				{
					expect: {
						target: tab('Discussion'),
						focused: true,
						aria: { 'aria-selected': 'false' },
					},
				},
				{
					expect: {
						target: tab('Overview'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: panel('Overview'), presence: 'visible' } },
				{ press: 'Enter' },
				{
					expect: {
						target: tab('Discussion'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: panel('Discussion'), presence: 'visible' } },
				{ press: 'InlineStart' },
				{ press: 'Space' },
				{
					expect: {
						target: tab('Tasks'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'Home and End move to the first and last tab; the arrows wrap at both ends',
			source: `${apg}: Keyboard Interaction (Home, End); ${docs}: Loop`,
			story: fixture,
			steps: [
				{ focus: tab('Overview') },
				{ press: 'End' },
				{ expect: { target: tab('Billing'), focused: true } },
				{ press: 'Home' },
				{ expect: { target: tab('Overview'), focused: true } },
				{ press: 'InlineStart' },
				{ expect: { target: tab('Billing'), focused: true } },
				{ press: 'InlineEnd' },
				{ expect: { target: tab('Overview'), focused: true } },
			],
		},
		{
			name: 'loop={false} stops the arrows at either end',
			source: `${docs}: Loop`,
			story: 'fluid-tabs--keyboard',
			steps: [
				{ focus: tab('Day') },
				{ press: 'InlineStart' },
				{ expect: { target: tab('Day'), focused: true } },
				{ press: 'End' },
				{
					expect: {
						target: tab('Year'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
				{ press: 'InlineEnd' },
				{ expect: { target: tab('Year'), focused: true } },
			],
		},
		{
			name: 'vertical tabs: Down and Up move, Left and Right do nothing',
			source: `${docs}: Vertical; ${apg}: Keyboard Interaction`,
			story: 'fluid-tabs--vertical-underline',
			steps: [
				{
					expect: {
						target: { role: 'tablist', name: 'Settings (underline)' },
						aria: { 'aria-orientation': 'vertical' },
					},
				},
				{ focus: tab('Profile') },
				{ press: 'ArrowRight' },
				{ expect: { target: tab('Profile'), focused: true } },
				{ press: 'ArrowLeft' },
				{ expect: { target: tab('Profile'), focused: true } },
				{ press: 'ArrowDown' },
				{
					expect: {
						target: tab('Billing'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
				{ press: 'ArrowUp' },
				{ expect: { target: tab('Profile'), focused: true } },
			],
		},
		{
			name: 'a disabled tab takes focus from the arrows but is never selected',
			source: `${docs}: Disabled, Tested Behavior`,
			story: 'fluid-tabs--disabled',
			steps: [
				{ focus: tab('Analytics') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: tab('Reports'),
						focused: true,
						aria: { 'aria-selected': 'false', 'aria-disabled': 'true' },
					},
				},
				{ press: 'Enter' },
				{
					expect: {
						target: tab('Reports'),
						aria: { 'aria-selected': 'false' },
					},
				},
				{
					expect: {
						target: tab('Overview'),
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'clicking a tab selects it and shows its panel; clicking the selected tab keeps it',
			source: `${docs}: Tested Behavior`,
			story: fixture,
			steps: [
				{ click: tab('Settings') },
				{
					expect: {
						target: tab('Settings'),
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: panel('Settings'), presence: 'visible' } },
				{ expect: { target: panel('Overview'), presence: 'unmounted' } },
				{ click: tab('Settings') },
				{
					expect: {
						target: tab('Settings'),
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'tabs rendered as links keep the tab role; the arrows follow the link they select',
			source: `${docs}: Links, Route Tabs`,
			story: 'fluid-tabs--links-underline',
			steps: [
				{ focus: tab('Overview') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: tab('Tasks'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
	],
}

runContract(tabsContract)
