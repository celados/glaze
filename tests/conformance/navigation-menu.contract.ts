import { runContract, type Contract, type Target } from './contract'

// NavigationMenu, from the WAI-ARIA APG disclosure navigation example
// (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)
// and UI SDK's NavigationMenu page
// (node_modules/@ui-sdk/solid/docs/components/navigation-menu.md,
// "Accessibility", "Keyboard" and "Tested Behavior").

const apg = 'APG disclosure navigation'
const docs = 'UI SDK navigation-menu.md'

const guides: Target = { role: 'button', name: 'Guides' }
const components: Target = { role: 'button', name: 'Components' }
const introduction: Target = {
	role: 'link',
	name: 'Introduction What Glaze is.',
}
const installation: Target = {
	role: 'link',
	name: 'Installation Add it to an app.',
}
const blog: Target = { role: 'link', name: 'Blog' }

export const navigationMenuContract: Contract = {
	component: 'NavigationMenu',
	popup: { content: '[data-slot="navigation-menu-viewport"]' },
	pattern: {
		name: 'disclosure',
		stories: [
			{
				story: 'fluid-navigation-menu--default',
				root: '[data-slot="navigation-menu-item"]:first-child > [data-slot="navigation-menu-trigger"]',
			},
		],
	},
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'a named navigation landmark: buttons that disclose links, and a plain current link',
			source: `${apg}: Roles, States and Properties`,
			story: 'fluid-navigation-menu--default',
			steps: [
				{
					expect: {
						target: { role: 'navigation', name: 'Main' },
						ariaSnapshot:
							'- navigation "Main":\n  - list:\n    - listitem:\n      - button "Guides" [expanded=false]\n    - listitem:\n      - button "Components" [expanded=false]\n    - listitem:\n      - link "Blog"',
					},
				},
				{ expect: { target: blog, aria: { 'aria-current': 'page' } } },
			],
		},
		{
			name: 'Enter opens a panel and keeps focus; Tab enters it; Escape closes it and returns focus',
			source: `${apg}: Keyboard Support; ${docs}: Keyboard`,
			story: 'fluid-navigation-menu--default',
			steps: [
				{ focus: guides },
				{ press: 'Enter' },
				{
					expect: {
						target: guides,
						focused: true,
						aria: { 'aria-expanded': 'true' },
					},
				},
				{ settle: true },
				{ press: 'Tab' },
				{ expect: { target: introduction, focused: true } },
				{ press: 'ArrowDown' },
				{ expect: { target: installation, focused: true } },
				{ press: 'Escape' },
				{
					expect: {
						target: guides,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'Shift+Tab from the first link returns to its trigger',
			source: `${docs}: Keyboard`,
			story: 'fluid-navigation-menu--default',
			steps: [
				{ focus: guides },
				{ press: 'Space' },
				{ settle: true },
				{ press: 'Tab' },
				{ expect: { target: introduction, focused: true } },
				{ press: 'Shift+Tab' },
				{
					expect: {
						target: guides,
						focused: true,
						aria: { 'aria-expanded': 'true' },
					},
				},
			],
		},
		{
			name: 'the inline-end arrow moves between top-level items; ArrowDown opens and enters a panel',
			source: `${docs}: Keyboard`,
			story: 'fluid-navigation-menu--default',
			steps: [
				{ focus: guides },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: components,
						focused: true,
						aria: { 'aria-expanded': 'false' },
					},
				},
				{ press: 'InlineEnd' },
				{ expect: { target: blog, focused: true } },
				{ focus: guides },
				{ press: 'ArrowDown' },
				{ settle: true },
				{ expect: { target: introduction, focused: true } },
			],
		},
	],
}

runContract(navigationMenuContract)
