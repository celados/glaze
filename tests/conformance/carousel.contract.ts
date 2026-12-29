import { runContract, type Contract, type Target } from './contract'

// Carousel, from the WAI-ARIA APG carousel pattern
// (https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) and UI SDK's Carousel
// page (node_modules/@ui-sdk/solid/docs/components/carousel.md,
// "Accessibility"). checkPattern has no carousel pattern; the indicators are a
// tablist with no tab panels, so the `tabs` pattern does not apply.

const apg = 'APG carousel'
const docs = 'UI SDK carousel.md'
const region: Target = { role: 'region', name: 'Photos' }
const next: Target = { role: 'button', name: 'Next slide' }
const previous: Target = { role: 'button', name: 'Previous slide' }
const tab = (name: string): Target => ({ role: 'tab', name })
const story = 'fluid-carousel--default'

export const carouselContract: Contract = {
	component: 'Carousel',
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'a named region described as a carousel; Previous is disabled on the first page',
			source: `${apg}: region, aria-roledescription; ${docs}: Previous is disabled on the first slide`,
			story,
			steps: [
				{
					expect: {
						target: region,
						aria: { 'aria-roledescription': 'carousel' },
					},
				},
				{ expect: { target: previous, aria: { 'aria-disabled': 'true' } } },
				{
					expect: { target: tab('Page 1'), aria: { 'aria-selected': 'true' } },
				},
			],
		},
		{
			name: 'Next shows the next page and keeps focus',
			source: `${docs}: Next shows the next slide; Next keeps focus`,
			story,
			steps: [
				{ click: next },
				{
					expect: { target: tab('Page 2'), aria: { 'aria-selected': 'true' } },
				},
				{ expect: { target: next, focused: true } },
			],
		},
		{
			name: 'the indicators are one tab stop; arrows move between them and show their page',
			source: `${docs}: Arrow keys move between indicators and show their page; The indicators are one tab stop`,
			story,
			steps: [
				{ focus: tab('Page 1') },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: tab('Page 2'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
				{ press: 'End' },
				{
					expect: {
						target: tab('Page 5'),
						focused: true,
						aria: { 'aria-selected': 'true' },
					},
				},
				{ expect: { target: next, aria: { 'aria-disabled': 'true' } } },
			],
		},
	],
}

runContract(carouselContract)
