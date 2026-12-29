import { runContract, type Contract, type Target } from './contract'

// Calendar, from the grid of the WAI-ARIA APG date picker dialog example
// (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)
// and UI SDK's Calendar page (node_modules/@ui-sdk/solid/docs/components/
// calendar.md, "Accessibility", "Keyboard" and "Tested Behavior").
// `checkPattern` has no grid pattern, so the rules are scenarios.

const apg = 'APG date picker dialog: grid'
const docs = 'UI SDK calendar.md'

const cell = (name: string): Target => ({ role: 'gridcell', name })
const oct14 = cell('Wednesday, October 14, 2026')
const oct15 = cell('Thursday, October 15, 2026')
const oct21 = cell('Wednesday, October 21, 2026')
const oct11 = cell('Sunday, October 11, 2026')
const oct17 = cell('Saturday, October 17, 2026')
const nov14 = cell('Saturday, November 14, 2026')

export const calendarContract: Contract = {
	component: 'Calendar',
	scenarios: [
		{
			name: 'a grid named by its month; weekday headers by their full names; Previous and Next named',
			source: `${apg}; ${docs}: Accessibility`,
			story: 'fluid-calendar--single',
			steps: [
				{
					expect: {
						target: { role: 'grid', name: 'October 2026' },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: { role: 'columnheader', name: 'Sunday' },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: { role: 'button', name: 'Previous month' },
						presence: 'visible',
					},
				},
				{
					expect: {
						target: oct14,
						aria: { 'aria-selected': 'true', tabindex: '0' },
					},
				},
				{
					expect: {
						target: cell('Friday, October 16, 2026'),
						aria: { 'aria-current': 'date' },
					},
				},
			],
		},
		{
			name: 'arrows move by day and week; Home and End to the week ends',
			source: `${apg}: Keyboard Support; ${docs}: Keyboard`,
			story: 'fluid-calendar--single',
			steps: [
				{ focus: oct14 },
				{ press: 'ArrowRight' },
				{ expect: { target: oct15, focused: true } },
				{ press: 'ArrowDown' },
				{
					expect: { target: cell('Thursday, October 22, 2026'), focused: true },
				},
				{ press: 'ArrowLeft' },
				{ expect: { target: oct21, focused: true } },
				{ press: 'Home' },
				{ expect: { target: cell('Sunday, October 18, 2026'), focused: true } },
				{ press: 'End' },
				{
					expect: { target: cell('Saturday, October 24, 2026'), focused: true },
				},
			],
		},
		{
			name: 'Page Down moves a month, keeping the day; Enter selects',
			source: `${apg}: Keyboard Support; ${docs}: Keyboard`,
			story: 'fluid-calendar--single',
			steps: [
				{ focus: oct14 },
				{ press: 'PageDown' },
				{
					expect: {
						target: cell('Saturday, November 14, 2026'),
						focused: true,
					},
				},
				{ press: 'Enter' },
				{ expect: { target: nov14, aria: { 'aria-selected': 'true' } } },
			],
		},
		{
			name: 'the grid is one tab stop',
			source: `${docs}: Keyboard ("The grid has one Tab stop")`,
			story: 'fluid-calendar--single',
			steps: [
				{ focus: oct14 },
				{ press: 'Shift+Tab' },
				{
					expect: {
						target: { role: 'button', name: 'Next month' },
						focused: true,
					},
				},
			],
		},
		{
			name: 'in a range, keys preview the end and Escape drops the start',
			source: `${docs}: Range; Keyboard`,
			story: 'fluid-calendar--range',
			steps: [
				{ focus: oct14 },
				{ press: 'ArrowLeft' },
				{ press: 'ArrowLeft' },
				{ press: 'ArrowLeft' },
				{ press: 'Enter' },
				{ press: 'ArrowRight' },
				{ expect: { target: cell('Monday, October 12, 2026'), focused: true } },
				{ press: 'Escape' },
				{ expect: { target: oct11, aria: { 'aria-selected': 'false' } } },
				{ expect: { target: oct17, aria: { 'aria-selected': 'true' } } },
			],
		},
		{
			name: 'Previous stops at the month of min',
			source: `${docs}: Min and Max`,
			story: 'fluid-calendar--bounds',
			steps: [
				{
					expect: {
						target: { role: 'button', name: 'Previous month' },
						disabled: true,
					},
				},
			],
		},
	],
}

runContract(calendarContract)
