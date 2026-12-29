import { runContract, type Contract } from './contract'

// Separator, from the WAI-ARIA `separator` role
// (https://www.w3.org/TR/wai-aria-1.2/#separator) and UI SDK's Separator page
// (node_modules/@ui-sdk/solid/docs/components/separator.md, "Decorative",
// "Accessibility" and "Tested Behavior"). The APG has no separator pattern and
// `checkPattern` none to run. A static separator is not focusable.

const aria = 'WAI-ARIA 1.2 separator'
const docs = 'UI SDK separator.md'

export const separatorContract: Contract = {
	component: 'Separator',
	scenarios: [
		{
			name: 'a separator is announced with its orientation',
			source: `${aria}: aria-orientation defaults to horizontal; ${docs}: Tested Behavior, "A separator is announced with its orientation"`,
			story: 'fluid-separator--horizontal',
			steps: [
				{
					expect: {
						target: { testId: 'profile' },
						aria: { role: 'separator', 'aria-orientation': 'horizontal' },
					},
				},
			],
		},
		{
			name: 'a decorative separator is skipped by assistive technology',
			source: `${docs}: Decorative, "A decorative separator gets role=\\"none\\" and no aria-orientation"`,
			story: 'fluid-separator--decorative',
			steps: [
				{
					expect: {
						target: { testId: 'or-line' },
						aria: { role: 'none', 'aria-orientation': null },
					},
				},
			],
		},
		{
			name: 'a separator takes no focus: Tab passes over it between the links',
			source: `${docs}: Tested Behavior, "A separator can't be focused"`,
			story: 'fluid-separator--vertical',
			steps: [
				{ focus: { role: 'link', name: 'Privacy' } },
				{ press: 'Tab' },
				{ expect: { target: { role: 'link', name: 'Terms' }, focused: true } },
			],
		},
	],
}

runContract(separatorContract)
