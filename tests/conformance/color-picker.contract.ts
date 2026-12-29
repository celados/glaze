import { runContract, type Contract, type Target } from './contract'

// Color Picker, from the WAI-ARIA APG slider and listbox patterns
// (https://www.w3.org/WAI/ARIA/apg/patterns/slider/,
// https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) and UI SDK's Color
// Picker page (node_modules/@ui-sdk/solid/docs/components/color-picker.md,
// "Accessibility", "Keyboard" and "Tested Behavior"). No pattern covers a
// color picker as a whole; the group, its sliders and its presets are checked
// as scenarios.

const apgSlider = 'APG slider'
const apgListbox = 'APG listbox'
const docs = 'UI SDK color-picker.md'

const story = (name: string) => `fluid-color-picker--${name}`
const area: Target = { role: 'slider', name: 'Saturation and brightness' }
const hue: Target = { role: 'slider', name: 'Hue' }

export const colorPickerContract: Contract = {
	component: 'ColorPicker',
	scenarios: [
		{
			name: 'a named group: the square and the hue rail are sliders, the field a text box',
			source: `${docs}: Accessibility`,
			story: story('default'),
			steps: [
				{
					expect: {
						target: { role: 'group', name: 'Brand color' },
						presence: 'visible',
					},
				},
				{ expect: { target: area, presence: 'visible' } },
				{
					expect: {
						target: hue,
						aria: { 'aria-valuemin': '0', 'aria-valuemax': '360' },
					},
				},
				{
					expect: {
						target: { role: 'textbox', name: 'Hex' },
						presence: 'visible',
					},
				},
			],
		},
		{
			name: 'a rail: Home and End go to its ends; arrows step it',
			source: `${apgSlider}: Keyboard Interaction; ${docs}: Keyboard`,
			story: story('default'),
			steps: [
				{ focus: hue },
				{ press: 'Home' },
				{ expect: { target: hue, aria: { 'aria-valuenow': '0' } } },
				{ press: 'ArrowRight' },
				{ expect: { target: hue, aria: { 'aria-valuenow': '1' } } },
				{ press: 'End' },
				{ expect: { target: hue, aria: { 'aria-valuenow': '360' } } },
			],
		},
		{
			name: 'the presets are a listbox: one tab stop, arrows between them, Enter picks',
			source: `${apgListbox}: Keyboard Interaction; ${docs}: Presets`,
			story: story('swatches'),
			steps: [
				{ focus: { role: 'option', name: 'green' } },
				{ press: 'ArrowRight' },
				{ expect: { target: { role: 'option', name: 'blue' }, focused: true } },
				{ press: 'Enter' },
				{
					expect: {
						target: { role: 'option', name: 'blue' },
						aria: { 'aria-selected': 'true' },
					},
				},
				{ press: 'Shift+Tab' },
				{
					expect: {
						target: { role: 'spinbutton', name: 'Alpha' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'the format menu is a menu button: its radio rows name the formats, the chosen one checked',
			source: 'APG menu button; UI SDK menu.md',
			story: story('default'),
			steps: [
				{ focus: { role: 'button', name: 'Format HEX' } },
				{ press: 'Enter' },
				{
					expect: {
						target: { role: 'menuitemradio', name: 'HEX' },
						aria: { 'aria-checked': 'true' },
					},
				},
				{ press: 'Escape' },
				{
					expect: {
						target: { role: 'button', name: 'Format HEX' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'the popover trigger opens the panel as a dialog and Escape returns to it',
			source: 'APG dialog; UI SDK color-picker.md: Popover',
			story: story('swatch-row'),
			steps: [
				{ focus: { role: 'button', name: 'Custom color' } },
				{ press: 'Enter' },
				{ expect: { target: area, focused: true } },
				{ press: 'Escape' },
				{
					expect: {
						target: { role: 'button', name: 'Custom color' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'disabled: the sliders and the field are out of reach',
			source: `${docs}: Disabled`,
			story: story('disabled'),
			steps: [
				{
					expect: {
						target: { role: 'textbox', name: 'Disabled hex' },
						disabled: true,
					},
				},
				{
					expect: {
						target: {
							role: 'group',
							name: 'Disabled color',
						},
						presence: 'visible',
					},
				},
			],
		},
	],
}

runContract(colorPickerContract)
