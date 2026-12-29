import { runContract, type Contract, type Target } from './contract'

// Timeline, from UI SDK's page
// (node_modules/@ui-sdk/solid/docs/components/timeline.md, "Accessibility",
// "Keyboard", "Status" and "Tested Behavior"): a list of list items, one tab
// stop, arrows between events, the current step `aria-current="step"`. No
// `checkPattern`: the checker has no list or feed pattern.

const docs = 'UI SDK timeline.md'

const placed: Target = { role: 'listitem', name: 'Order placed' }
const packed: Target = { role: 'listitem', name: 'Packed' }
const shipped: Target = { role: 'listitem', name: 'Shipped, in progress' }
const delivered: Target = { role: 'listitem', name: 'Delivered' }
const goTo: Target = { role: 'button', name: 'Go to current step' }
const built: Target = { role: 'listitem', name: 'Built' }
const tested: Target = { role: 'listitem', name: 'Tested' }
const shippedRow: Target = { role: 'listitem', name: 'Shipped' }

export const timelineContract: Contract = {
	component: 'Timeline',
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'a named list of list items, each named by its title; marker and connector out of the tree',
			source: `${docs}: Accessibility`,
			story: 'fluid-timeline--status',
			steps: [
				{
					expect: {
						target: { role: 'list', name: 'Order status' },
						ariaSnapshot: [
							'- list "Order status":',
							'  - listitem "Order placed":',
							'    - text: Order placed',
							'    - time: Nov 1',
							'    - text: We received your order.',
							'  - listitem "Packed":',
							'    - text: Packed',
							'    - time: Nov 2',
							'    - text: Your items left the shelf.',
							'  - listitem "Shipped, in progress":',
							'    - text: Shipped, in progress',
							'    - time: Nov 3',
							'    - text: On its way with the carrier.',
							'  - listitem "Delivered":',
							'    - text: Delivered',
							'    - time: Nov 5',
							'    - text: Expected by Thursday.',
						].join('\n'),
					},
				},
				{
					expect: {
						target: shipped,
						aria: { 'aria-current': 'step', tabindex: '0' },
					},
				},
				{
					expect: { target: placed, aria: { 'aria-current': null } },
				},
			],
		},
		{
			name: 'Tab lands on the current step first',
			source: `${docs}: Status`,
			story: 'fluid-timeline--status',
			steps: [
				{ focus: goTo },
				{ press: 'Tab' },
				{ expect: { target: shipped, focused: true } },
			],
		},
		{
			name: 'Up and Down move between events; Home and End jump to the ends',
			source: `${docs}: Keyboard`,
			story: 'fluid-timeline--status',
			steps: [
				{ focus: shipped },
				{ press: 'ArrowUp' },
				{ expect: { target: packed, focused: true } },
				{ press: 'ArrowDown' },
				{ expect: { target: shipped, focused: true } },
				{ press: 'End' },
				{ expect: { target: delivered, focused: true } },
				{ press: 'Home' },
				{ expect: { target: placed, focused: true } },
			],
		},
		{
			name: "the controller's focus() moves focus to an item",
			source: `${docs}: Status`,
			story: 'fluid-timeline--status',
			steps: [
				{ focus: placed },
				{ click: goTo },
				{ expect: { target: shipped, focused: true } },
			],
		},
		{
			name: 'horizontal: the inline arrows move, swapped right to left, and wrap',
			source: `${docs}: Horizontal`,
			story: 'fluid-timeline--toned',
			steps: [
				{ focus: built },
				{ press: 'InlineEnd' },
				{ expect: { target: tested, focused: true } },
				{ press: 'InlineStart' },
				{ press: 'InlineStart' },
				{ expect: { target: shippedRow, focused: true } },
			],
		},
	],
}

runContract(timelineContract)
