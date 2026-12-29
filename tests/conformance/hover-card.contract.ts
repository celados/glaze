import { runContract, type Contract, type Target } from './contract'

// HoverCard, from UI SDK's HoverCard page
// (node_modules/@ui-sdk/solid/docs/components/hover-card.md, "Keyboard").
// APG has no hover card pattern, and `checkPattern` none: scenarios only. A
// hover card is extra content for sighted pointer and keyboard users; its
// trigger is a link that works on its own.

const docs = 'UI SDK hover-card.md'

const hollis: Target = { role: 'link', name: '@hollis' }
const posts: Target = { role: 'link', name: 'Posts' }

const fixture = 'fluid-hover-card--default'

export const hoverCardContract: Contract = {
	component: 'HoverCard',
	popup: { content: '[data-slot="hover-card-content"]' },
	scenarios: [
		{
			name: 'keyboard focus on the link opens the card and leaves focus on the link',
			source: `${docs}: focusing the trigger opens the card after the delay`,
			story: fixture,
			steps: [
				{ press: 'Tab' },
				{ expect: { target: hollis, focused: true } },
				{ settle: true },
				{ expect: { target: posts, presence: 'visible' } },
				{ expect: { target: hollis, focused: true } },
			],
		},
		{
			name: 'Tab moves into the open card',
			source: `${docs}: the card's links are reachable with Tab`,
			story: fixture,
			steps: [
				{ press: 'Tab' },
				{ settle: true },
				{ expect: { target: posts, presence: 'visible' } },
				{ press: 'Tab' },
				{ expect: { target: posts, focused: true } },
			],
		},
		{
			name: 'Escape closes it and returns focus to the link',
			source: `${docs}: Escape closes the card`,
			story: fixture,
			steps: [
				{ press: 'Tab' },
				{ settle: true },
				{ expect: { target: posts, presence: 'visible' } },
				{ press: 'Escape' },
				{ settle: true },
				{ expect: { target: posts, presence: 'unmounted' } },
				{ expect: { target: hollis, focused: true } },
			],
		},
	],
}

runContract(hoverCardContract)
