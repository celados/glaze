import { runContract, type Contract, type Target } from './contract'

// ScrollArea, from UI SDK's Scroll Area page
// (node_modules/@ui-sdk/solid/docs/components/scroll-area.md, "Accessibility",
// "Keyboard" and "Tested Behavior"). No WAI-ARIA pattern covers scroll areas
// and `checkPattern` has none to run: keyboard access follows axe's
// scrollable-region-focusable rule, as UI SDK's page says.

const docs = 'UI SDK scroll-area.md'

const rows: Target = { role: 'region', name: 'Rows' }
const terms: Target = { role: 'region', name: 'Terms of service' }

export const scrollAreaContract: Contract = {
	component: 'ScrollArea',
	scenarios: [
		{
			name: 'a viewport that scrolls and holds nothing focusable is a named tab stop',
			source: `${docs}: Keyboard ("A viewport that scrolls and holds nothing focusable is a tab stop")`,
			story: 'fluid-scroll-area--vertical',
			steps: [
				{ press: 'Tab' },
				{ expect: { target: rows, focused: true } },
				{ press: 'End' },
				{ expect: { target: rows, aria: { 'data-at-end': '' } } },
			],
		},
		{
			name: 'a viewport that does not scroll is no tab stop',
			source: `${docs}: Tested Behavior ("A viewport that doesn't scroll is no tab stop")`,
			story: 'fluid-scroll-area--fits',
			steps: [{ expect: { target: rows, aria: { tabindex: '-1' } } }],
		},
		{
			name: 'a text-only popover body is a tab stop named as its dialog',
			source: `${docs}: Keyboard; conventions §5 (a focusable viewport is named by its owner)`,
			story: 'fluid-scroll-area--in-popover',
			steps: [
				{ click: { role: 'button', name: 'Terms' } },
				// The body becomes a tab stop once UI SDK has measured its overflow,
				// the frame after the popover mounts.
				{ expect: { target: terms, aria: { tabindex: '0' } } },
				{ press: 'Tab' },
				{ expect: { target: terms, focused: true } },
			],
		},
	],
}

runContract(scrollAreaContract)
