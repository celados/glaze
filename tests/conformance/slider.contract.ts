import { runContract, type Contract, type Target } from './contract'

// Slider, from the WAI-ARIA APG slider and multi-thumb slider patterns
// (https://www.w3.org/WAI/ARIA/apg/patterns/slider/,
// https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/) and UI SDK's
// Slider page (node_modules/@ui-sdk/solid/docs/components/slider.md,
// "Accessibility", "Keyboard" and "Tested Behavior"). Every scenario runs left
// to right and right to left: `InlineEnd` is the arrow toward the end of the
// line, which increases the value in both.

const apg = 'APG slider'
const multi = 'APG multi-thumb slider'
const docs = 'UI SDK slider.md'

const value: Target = { role: 'slider', name: 'Value' }
const opacity: Target = { role: 'slider', name: 'Opacity' }
const rangeMin: Target = { role: 'slider', name: 'Minimum' }
const rangeMax: Target = { role: 'slider', name: 'Maximum' }
const rating: Target = { role: 'slider', name: 'Rating' }
const priceMax: Target = { role: 'slider', name: 'Price maximum' }
const bass: Target = { role: 'slider', name: 'Bass' }
const locked: Target = { role: 'slider', name: 'Locked' }
const volume: Target = { role: 'slider', name: 'Volume' }

export const sliderContract: Contract = {
	component: 'Slider',
	directions: ['ltr', 'rtl'],
	pattern: {
		name: 'slider',
		stories: [
			{ story: 'fluid-slider--compact', root: '[data-slot="slider"]' },
			{ story: 'fluid-slider--range', root: '[data-slot="slider"]' },
			{ story: 'fluid-slider--format', root: '[data-slot="slider"]' },
			{ story: 'fluid-slider--default', root: '[data-slot="slider"]' },
			{
				story: 'fluid-slider--default-scrubber',
				root: '[data-slot="slider"]',
			},
			{
				story: 'fluid-slider--vertical',
				root: '[data-slot="slider"][data-orientation="vertical"]',
			},
		],
	},
	scenarios: [
		{
			name: 'each thumb is a slider named by its label, with its value and formatted text',
			source: `${apg}: Roles, States and Properties; ${docs}: Format and Locale`,
			story: 'fluid-slider--format',
			steps: [
				{
					expect: {
						target: opacity,
						value: '75',
						aria: { 'aria-valuetext': '75%' },
					},
				},
			],
		},
		{
			name: 'the arrows move one step: toward the end of the line and up increase, the others decrease',
			source: `${apg}: Keyboard Interaction; ${docs}: Keyboard`,
			story: 'fluid-slider--compact',
			steps: [
				{ focus: value },
				{ press: 'InlineEnd' },
				{ expect: { target: value, focused: true, value: '26' } },
				{ press: 'ArrowUp' },
				{ expect: { target: value, value: '27' } },
				{ press: 'InlineStart' },
				{ expect: { target: value, value: '26' } },
				{ press: 'ArrowDown' },
				{ expect: { target: value, value: '25' } },
			],
		},
		{
			name: 'Page Up, Page Down and Shift with an arrow move ten steps',
			source: `${apg}: Keyboard Interaction; ${docs}: Large Step`,
			story: 'fluid-slider--compact',
			steps: [
				{ focus: value },
				{ press: 'PageUp' },
				{ expect: { target: value, value: '35' } },
				{ press: 'PageDown' },
				{ expect: { target: value, value: '25' } },
				{ press: 'Shift+InlineEnd' },
				{ expect: { target: value, value: '35' } },
				{ press: 'Shift+ArrowDown' },
				{ expect: { target: value, value: '25' } },
			],
		},
		{
			name: 'Home and End go to the bounds, and a value never passes them',
			source: `${apg}: Keyboard Interaction; ${docs}: Tested Behavior`,
			story: 'fluid-slider--compact',
			steps: [
				{ focus: value },
				{ press: 'End' },
				{ expect: { target: value, value: '100' } },
				{ press: 'InlineEnd' },
				{ press: 'PageUp' },
				{ expect: { target: value, value: '100' } },
				{ press: 'Home' },
				{ expect: { target: value, value: '0' } },
				{ press: 'InlineStart' },
				{ expect: { target: value, value: '0' } },
			],
		},
		{
			name: 'Tab moves through a range thumb by thumb; Home and End stop at the neighbour',
			source: `${multi}: Keyboard Interaction; ${docs}: Tested Behavior`,
			story: 'fluid-slider--range',
			steps: [
				{ focus: rangeMin },
				{ press: 'Tab' },
				{ expect: { target: rangeMax, focused: true } },
				{ press: 'Shift+Tab' },
				{ expect: { target: rangeMin, focused: true } },
				{ press: 'End' },
				{ expect: { target: rangeMin, value: '75' } },
				{ expect: { target: rangeMax, value: '75' } },
				{ focus: rangeMax },
				{ press: 'Home' },
				{ expect: { target: rangeMax, value: '75' } },
				{ press: 'End' },
				{ expect: { target: rangeMax, value: '100' } },
			],
		},
		{
			name: 'each range thumb reports how far it can go',
			source: `${multi}: Roles, States and Properties`,
			story: 'fluid-slider--range',
			steps: [
				{ expect: { target: rangeMin, aria: { max: '75', min: '0' } } },
				{ expect: { target: rangeMax, aria: { max: '100', min: '25' } } },
			],
		},
		{
			name: 'minStepsBetweenThumbs keeps neighbours apart for keys; largeStep sets the Page keys',
			source: `${docs}: Distance Between Thumbs, Large Step`,
			story: 'fluid-slider--min-gap',
			steps: [
				{ focus: priceMax },
				{ press: 'Home' },
				{ expect: { target: priceMax, value: '40' } },
				{ press: 'PageUp' },
				{ expect: { target: priceMax, value: '70' } },
			],
		},
		{
			name: 'a vertical slider says so, and ArrowUp increases it',
			source: `${apg}: Roles, States and Properties; ${docs}: Vertical`,
			story: 'fluid-slider--vertical',
			steps: [
				{
					expect: {
						target: bass,
						aria: { 'aria-orientation': 'vertical' },
						value: '50',
					},
				},
				{ focus: bass },
				{ press: 'ArrowUp' },
				{ expect: { target: bass, value: '51' } },
				{ press: 'ArrowDown' },
				{ press: 'ArrowDown' },
				{ expect: { target: bass, value: '49' } },
			],
		},
		{
			name: 'a value list: the arrows walk to the neighbouring entry, Home and End to the ends; the value is the entry',
			source: `${apg}: Keyboard Interaction; Glaze \`steps\` (src/components/slider.tsx)`,
			story: 'fluid-slider--non-uniform-steps',
			steps: [
				{
					expect: {
						target: rating,
						value: '0.7',
						aria: { 'aria-valuetext': '0.7 A' },
					},
				},
				{ focus: rating },
				{ press: 'InlineEnd' },
				{
					expect: {
						target: rating,
						value: '1.1',
						aria: { 'aria-valuetext': '1.1 A' },
					},
				},
				{ press: 'InlineStart' },
				{ press: 'InlineStart' },
				{ expect: { target: rating, value: '0.5' } },
				{ press: 'ArrowDown' },
				{ expect: { target: rating, value: '0.1' } },
				{ press: 'ArrowDown' },
				{ expect: { target: rating, value: '0.1' } },
				{ press: 'End' },
				{ expect: { target: rating, value: '1.3' } },
				{ press: 'PageDown' },
				{ expect: { target: rating, value: '0.1' } },
			],
		},
		{
			name: 'a disabled slider cannot take focus and never changes',
			source: `${docs}: Disabled`,
			story: 'fluid-slider--disabled',
			steps: [
				{ expect: { target: locked, disabled: true, value: '50' } },
				{ focus: locked },
				{ expect: { target: locked, focused: false } },
			],
		},
		{
			name: 'a read-only slider is focusable, reports it, and keys leave it',
			source: `${docs}: Read-Only`,
			story: 'fluid-slider--read-only',
			steps: [
				{ focus: volume },
				{
					expect: {
						target: volume,
						focused: true,
						aria: { 'aria-readonly': 'true' },
					},
				},
				{ press: 'InlineEnd' },
				{ press: 'End' },
				{ press: 'PageDown' },
				{ expect: { target: volume, focused: true, value: '40' } },
			],
		},
	],
}

runContract(sliderContract)
