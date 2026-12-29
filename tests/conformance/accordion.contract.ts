import { runContract, type Contract, type Target } from './contract'

// Accordion, from the WAI-ARIA APG accordion pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) and UI SDK's Accordion
// page (node_modules/@ui-sdk/solid/docs/components/accordion.md,
// "Composition", "Accessibility", "Disabled", "Collapsible", "Multiple"). The
// APG removed arrow keys, Home and End from the pattern; UI SDK follows it:
// Tab moves between triggers, Enter and Space toggle, and a disabled trigger
// stays in the tab order. Every scenario runs left to right and right to left.

const apg = 'APG accordion'
const docs = 'UI SDK accordion.md'

const trigger = (name: string): Target => ({ role: 'button', name })
const region = (name: string): Target => ({ role: 'region', name })

const fixture = 'fluid-accordion--fixture'
const root = '[data-slot="accordion"]'

export const accordionContract: Contract = {
	component: 'Accordion',
	directions: ['ltr', 'rtl'],
	pattern: {
		name: 'accordion',
		stories: [
			{ story: fixture, root },
			{ story: 'fluid-accordion--fixture-multiple', root },
			{ story: 'fluid-accordion--fixture-fixed', root },
			{ story: 'fluid-accordion--single-expand', root },
			{ story: 'fluid-accordion--keep-mounted', root },
			{ story: 'fluid-accordion--rtl', root },
		],
	},
	scenarios: [
		{
			name: 'each trigger sits in a heading, controls its panel, and the panel is a region labelled by its trigger',
			source: `${apg}: WAI-ARIA Roles, States, and Properties; ${docs}: Accessibility (Structure)`,
			story: fixture,
			steps: [
				{
					expect: {
						target: { role: 'heading', name: 'How does it open?' },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: trigger('How does it open?'),
						aria: { 'aria-expanded': 'true' },
						controls: region('How does it open?'),
					},
				},
				{
					expect: {
						target: trigger('What is fluid hover?'),
						aria: { 'aria-expanded': 'false' },
					},
				},
				{
					expect: { target: region('How does it open?'), presence: 'visible' },
				},
				{
					expect: {
						target: region('What is fluid hover?'),
						presence: 'unmounted',
					},
				},
			],
		},
		{
			name: 'Tab moves through every trigger in order, the disabled one included; arrows leave focus where it is',
			source: `${apg}: Keyboard Interaction (Tab); ${docs}: Accessibility (Keyboard)`,
			story: 'fluid-accordion--fixture-multiple',
			steps: [
				{ focus: trigger('What is fluid hover?') },
				{ press: 'ArrowDown' },
				{ expect: { target: trigger('What is fluid hover?'), focused: true } },
				{ press: 'End' },
				{ expect: { target: trigger('What is fluid hover?'), focused: true } },
				{ press: 'Tab' },
				// The first item is open (multiple): its panel holds no focusable
				// content, so Tab goes on to the next trigger.
				{ expect: { target: trigger('How does it open?'), focused: true } },
				{ press: 'Tab' },
				{ expect: { target: trigger('Why a tint?'), focused: true } },
				{ press: 'Tab' },
				{
					expect: {
						target: trigger('Locked item'),
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'Shift+Tab' },
				{ expect: { target: trigger('Why a tint?'), focused: true } },
			],
		},
		{
			name: 'Enter and Space toggle the focused trigger; one item open at a time closes the other',
			source: `${apg}: Keyboard Interaction (Enter or Space); ${docs}: Accessibility (Expanding and collapsing)`,
			story: fixture,
			steps: [
				{ focus: trigger('Why a tint?') },
				{ press: 'Enter' },
				{
					expect: {
						target: trigger('Why a tint?'),
						focused: true,
						aria: { 'aria-expanded': 'true' },
					},
				},
				{
					expect: {
						target: trigger('How does it open?'),
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ expect: { target: region('Why a tint?'), presence: 'visible' } },
				{ press: 'Space' },
				{
					expect: {
						target: trigger('Why a tint?'),
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ expect: { target: region('Why a tint?'), presence: 'unmounted' } },
			],
		},
		{
			name: 'a disabled item stays focusable, is marked disabled, and Enter and a press leave it closed',
			source: `${docs}: Disabled; Accessibility (Disabled, Keyboard)`,
			story: 'fluid-accordion--disabled',
			steps: [
				{ focus: trigger('Premium feature information') },
				{
					expect: {
						target: trigger('Premium feature information'),
						focused: true,
						aria: { 'aria-disabled': 'true', 'aria-expanded': 'false' },
					},
				},
				{ press: 'Enter' },
				{ press: 'Space' },
				{
					expect: {
						target: trigger('Premium feature information'),
						aria: { 'aria-expanded': 'false' },
					},
				},
				// A disabled trigger in an enabled item.
				{ focus: trigger('How do I update my email?') },
				{ press: 'Enter' },
				{
					expect: {
						target: trigger('How do I update my email?'),
						aria: { 'aria-disabled': 'true', 'aria-expanded': 'false' },
					},
				},
				// A disabled accordion disables every trigger.
				{
					expect: {
						target: trigger('Another frozen section'),
						aria: { 'aria-disabled': 'true' },
					},
				},
			],
		},
		{
			name: 'collapsible={false}: the open trigger reports aria-disabled and stays open until another opens',
			source: `${docs}: Collapsible; Accessibility (Enhancements)`,
			story: 'fluid-accordion--fixture-fixed',
			steps: [
				{
					expect: {
						target: trigger('How does it open?'),
						aria: { 'aria-expanded': 'true', 'aria-disabled': 'true' },
					},
				},
				// Pressing it leaves it open. The runner's click refuses an
				// `aria-disabled` button (not actionable for Playwright), so the
				// keyboard press is here and the pointer press, by coordinates, is
				// tests/storybook/accordion.spec.ts ("collapsible={false}: a pointer
				// press …").
				{ focus: trigger('How does it open?') },
				{ press: 'Enter' },
				{
					expect: {
						target: trigger('How does it open?'),
						focused: true,
						aria: { 'aria-expanded': 'true' },
					},
				},
				{ click: trigger('Why a tint?') },
				{
					expect: {
						target: trigger('Why a tint?'),
						aria: { 'aria-expanded': 'true', 'aria-disabled': 'true' },
					},
				},
				{
					expect: {
						target: trigger('How does it open?'),
						aria: { 'aria-expanded': 'false', 'aria-disabled': null },
					},
				},
			],
		},
		{
			name: 'multiple: items open and close independently',
			source: `${docs}: Multiple; Accessibility (Multiple)`,
			story: 'fluid-accordion--fixture-multiple',
			steps: [
				{
					expect: {
						target: region('What is fluid hover?'),
						presence: 'visible',
					},
				},
				{ expect: { target: region('Why a tint?'), presence: 'visible' } },
				{ click: trigger('How does it open?') },
				{
					expect: { target: region('How does it open?'), presence: 'visible' },
				},
				{
					expect: {
						target: region('What is fluid hover?'),
						presence: 'visible',
					},
				},
				{ click: trigger('What is fluid hover?') },
				{
					expect: {
						target: region('What is fluid hover?'),
						presence: 'unmounted',
					},
				},
				{ expect: { target: region('Why a tint?'), presence: 'visible' } },
			],
		},
		{
			name: 'Tab moves from an expanded trigger into its panel; a kept-mounted closed panel leaves the tab order',
			source: `${docs}: Accessibility (Keyboard, Mounting); Keep Mounted`,
			story: 'fluid-accordion--keep-mounted',
			steps: [
				{ focus: trigger('Reply to this thread') },
				{ press: 'Tab' },
				{
					expect: {
						target: { role: 'textbox', name: 'Message' },
						focused: true,
					},
				},
				{ press: 'Shift+Tab' },
				{ press: 'Enter' },
				// Kept in the page, hidden. The runner finds hidden targets by role
				// and exact name (`includeHidden`), but Playwright names a hidden
				// region from its trigger's hidden text too (the aria-hidden
				// semibold copy: "Reply to this thread Reply to this thread"), so
				// the field inside it is the witness here; the spec asserts the
				// region itself ("keepMounted keeps a closed panel …").
				{
					expect: {
						target: { role: 'textbox', name: 'Message' },
						presence: 'hidden',
					},
				},
				{
					expect: {
						target: trigger('Reply to this thread'),
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ press: 'Tab' },
				{ expect: { target: trigger('Formatting'), focused: true } },
			],
		},
	],
}

runContract(accordionContract)
