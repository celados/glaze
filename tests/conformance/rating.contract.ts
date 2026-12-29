import { runContract, type Contract, type Target } from './contract'

// Rating, from the WAI-ARIA APG radio group pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/radio/), which UI SDK's Rating
// follows, and UI SDK's Rating page
// (node_modules/@ui-sdk/solid/docs/components/rating.md, "Accessibility",
// "Keyboard" and "Tested Behavior").

const apg = 'APG radio group'
const docs = 'UI SDK rating.md'

const stay: Target = { role: 'radiogroup', name: 'Stay' }
const three: Target = { role: 'radio', name: '3 stars' }
const four: Target = { role: 'radio', name: '4 stars' }
const five: Target = { role: 'radio', name: '5 stars' }
const one: Target = { role: 'radio', name: '1 star' }
const halfThree: Target = { role: 'radio', name: '3.5 stars' }
const halfFour: Target = { role: 'radio', name: '4 stars' }
const send: Target = { role: 'button', name: 'Send review' }

// The checker expects the arrows to wrap, where UI SDK documents that a rating
// stops at the ends unless `loop` is set (asserted below). Its count of the
// hidden native radios is fixed in 0.1.0-beta.7 (vercel-labs/ui#514).
const stopsAtEnds = {
	rule: /^- button\[role=radio\]: Arrow(Down|Right|Up|Left) should move focus to the (next|previous) radio, wrapping around, button\[role=radio\], but focus stayed \(APG radio group\)\.$/,
	uiSdk: '0.1.0-beta.26',
	reason:
		'checkPattern expects the arrows to wrap; a rating stops at the ends unless `loop` (UI SDK rating.md, Keyboard)',
}

export const ratingContract: Contract = {
	component: 'Rating',
	pattern: {
		name: 'radio-group',
		stories: [
			{
				story: 'fluid-rating--default',
				root: '[data-slot="rating"]',
				known: stopsAtEnds,
			},
		],
	},
	scenarios: [
		{
			name: 'a named radiogroup with a radio per star, named by its score',
			source: `${docs}: Accessibility`,
			story: 'fluid-rating--default',
			steps: [
				{
					expect: {
						target: stay,
						ariaSnapshot:
							'- radiogroup "Stay":\n  - radio "1 star"\n  - radio "2 stars"\n  - radio "3 stars" [checked]\n  - radio "4 stars"\n  - radio "5 stars"',
					},
				},
			],
		},
		{
			name: 'arrows move and set the score, and stop at the ends',
			source: `${apg}: Keyboard Interaction; ${docs}: Keyboard`,
			story: 'fluid-rating--default',
			steps: [
				{ focus: three },
				{ press: 'ArrowRight' },
				{
					expect: {
						target: four,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
				{ press: 'ArrowRight' },
				{ expect: { target: five, focused: true } },
				{ press: 'ArrowRight' },
				{
					expect: {
						target: five,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
			],
		},
		{
			name: 'half stars: each half is its own radio',
			source: `${docs}: Half Stars`,
			story: 'fluid-rating--half',
			steps: [
				{ focus: halfThree },
				{ press: 'ArrowRight' },
				{
					expect: {
						target: halfFour,
						focused: true,
						aria: { 'aria-checked': 'true' },
					},
				},
			],
		},
		{
			name: 'read-only is one image named by getValueLabel, with no radios',
			source: `${docs}: Read-Only, Accessibility`,
			story: 'fluid-rating--read-only',
			steps: [
				{
					expect: {
						target: { role: 'img', name: '4.2 out of 5 stars' },
						presence: 'visible',
					},
				},
			],
		},
		{
			name: 'disabled radios cannot take focus',
			source: `${docs}: Disabled`,
			story: 'fluid-rating--disabled',
			steps: [
				{
					expect: {
						target: { role: 'radio', name: '2 stars' },
						disabled: true,
					},
				},
			],
		},
		{
			name: 'a required rating with no score blocks the form and takes focus',
			source: `${docs}: Form`,
			story: 'fluid-rating--form',
			steps: [{ click: send }, { expect: { target: one, focused: true } }],
		},
	],
}

runContract(ratingContract)
