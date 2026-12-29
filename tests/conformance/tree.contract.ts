import { runContract, type Contract, type Target } from './contract'

// Tree, from the WAI-ARIA APG tree view pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) and UI SDK's Tree page
// (node_modules/@ui-sdk/solid/docs/components/tree.md, "Keyboard").

const apg = 'APG tree view'
const docs = 'UI SDK tree.md'
const item = (name: string): Target => ({ role: 'treeitem', name })
const story = 'fluid-tree--default'

export const treeContract: Contract = {
	component: 'Tree',
	pattern: {
		name: 'tree',
		stories: [
			{ story, root: '[role="tree"]' },
			{ story: 'fluid-tree--multiple', root: '[role="tree"]' },
		],
	},
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'Tab enters at the selected item',
			source: `${docs}: Tab enters at the current page, the selected item, or the first item`,
			story,
			steps: [
				{ press: 'Tab' },
				{
					expect: {
						target: item('page.tsx'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
			],
		},
		{
			name: 'the inline-end arrow expands a branch then enters it; the inline-start arrow goes back to its parent and collapses it',
			source: `${apg}: Right Arrow, Left Arrow; ${docs}: In right-to-left text, Left and Right swap`,
			story,
			steps: [
				{ focus: item('components') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: item('components'),
						aria: { 'aria-expanded': 'true' },
					},
				},
				{ press: 'InlineEnd' },
				{ expect: { target: item('button.tsx'), focused: true } },
				{ press: 'InlineStart' },
				{ expect: { target: item('components'), focused: true } },
				{ press: 'InlineStart' },
				{
					expect: {
						target: item('components'),
						aria: { 'aria-expanded': 'false' },
					},
				},
			],
		},
		{
			name: 'Down and Up move between visible items; Home and End reach the ends',
			source: `${apg}: Down Arrow, Up Arrow, Home, End`,
			story,
			steps: [
				{ focus: item('app') },
				{ press: 'ArrowDown' },
				{ expect: { target: item('layout.tsx'), focused: true } },
				{ press: 'End' },
				{ expect: { target: item('README.md'), focused: true } },
				{ press: 'Home' },
				{ expect: { target: item('app'), focused: true } },
			],
		},
		{
			name: 'a disabled item takes focus but is not selected',
			source: `${docs}: Disabled items take focus but can't be selected`,
			story: 'fluid-tree--disabled',
			steps: [
				{ focus: item('layout.tsx') },
				{ press: 'Enter' },
				{
					expect: {
						target: item('layout.tsx'),
						focused: true,
						aria: { 'aria-selected': 'false' },
					},
				},
			],
		},
	],
}

runContract(treeContract)
