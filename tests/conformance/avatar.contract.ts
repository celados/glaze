import { runContract, type Contract } from './contract'

// Avatar, from UI SDK's Avatar page
// (node_modules/@ui-sdk/solid/docs/components/avatar.md, "Accessibility",
// "Interactive Avatar"): the image is named by meaningful `alt` text, the
// fallback names the person with visually hidden text, and an avatar that acts
// is a button whose name holds while the image loads. No APG pattern applies.

const docs = 'UI SDK avatar.md'

export const avatarContract: Contract = {
	component: 'Avatar',
	scenarios: [
		{
			name: 'a loaded picture is an image named by the person',
			source: `${docs}: Accessibility`,
			story: 'fluid-avatar--sizes',
			steps: [
				{
					expect: {
						target: { role: 'img', name: 'Alan Turing' },
						presence: 'visible',
					},
				},
			],
		},
		{
			name: 'the initials are hidden; the fallback reads the person’s name',
			source: `${docs}: Accessibility`,
			story: 'fluid-avatar--fallback',
			steps: [
				{
					expect: {
						target: { testId: 'avatar-fallbacks' },
						ariaSnapshot: '- text: Margaret Hamilton Broken Image Custom',
					},
				},
			],
		},
		{
			name: 'an avatar that acts is a button with the person’s name, reached by Tab',
			source: `${docs}: Interactive Avatar`,
			story: 'fluid-avatar--interactive',
			steps: [
				{ press: 'Tab' },
				{
					expect: {
						target: { role: 'button', name: 'Open profile' },
						focused: true,
					},
				},
			],
		},
	],
}

runContract(avatarContract)
