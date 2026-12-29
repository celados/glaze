import { runContract, type Contract, type Target } from './contract'

// Tooltip, from the WAI-ARIA APG tooltip pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) and UI SDK's Tooltip
// page (node_modules/@ui-sdk/solid/docs/components/tooltip.md). APG has no
// `checkPattern` for tooltips: scenarios only.

const apg = 'APG tooltip'
const docs = 'UI SDK tooltip.md'

const share: Target = { role: 'button', name: 'Share' }
const tip: Target = { role: 'tooltip', name: 'Anyone with the link can view' }

const library: Target = { role: 'tooltip', name: 'Add to library' }

const fixture = 'fluid-tooltip--description'

export const tooltipContract: Contract = {
	component: 'Tooltip',
	popup: { content: '[data-slot="tooltip-content"]' },
	scenarios: [
		{
			name: 'keyboard focus shows it, and it describes the trigger',
			source: `${apg}: shown on focus, aria-describedby; ${docs}`,
			story: fixture,
			steps: [
				{ press: 'Tab' },
				{ expect: { target: share, focused: true } },
				{ expect: { target: tip, presence: 'visible' } },
				{
					expect: {
						target: share,
						description: 'Anyone with the link can view',
					},
				},
			],
		},
		{
			name: 'Escape hides it and leaves focus on the trigger',
			source: `${apg}: Escape dismisses the tooltip`,
			story: fixture,
			steps: [
				{ press: 'Tab' },
				{ expect: { target: tip, presence: 'visible' } },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: share, focused: true } },
				{ expect: { target: tip, presence: 'hidden' } },
			],
		},
		{
			name: 'focus leaving the trigger hides it',
			source: `${apg}: hidden when focus leaves`,
			story: 'fluid-tooltip--basic',
			steps: [
				{ press: 'Tab' },
				{ expect: { target: library, presence: 'visible' } },
				{ press: 'Tab' },
				{
					expect: { target: { role: 'button', name: 'After' }, focused: true },
				},
				{ settle: true },
				{ expect: { target: library, presence: 'hidden' } },
			],
		},
	],
}

runContract(tooltipContract)
