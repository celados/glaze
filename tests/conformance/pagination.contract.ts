import { runContract, type Contract, type Target } from './contract'

// Pagination, from UI SDK's Pagination page
// (node_modules/@ui-sdk/solid/docs/components/pagination.md, "Accessibility",
// "Tested Behavior", "Links") and the common practice it names: there is no
// WAI-ARIA pattern for pagination (so no `checkPattern`), only a named
// `navigation` landmark around a list of links or buttons with
// `aria-current="page"` on the current one. Glaze's own choices are the
// default names: the landmark "Pagination" and the glyph-only steps
// "Previous page" / "Next page" / "First page" / "Last page". Pagination has
// no arrow keys; every scenario runs left to right and right to left (Tab
// order and the range do not change with direction).

const docs = 'UI SDK pagination.md'

const page = (n: number): Target => ({ role: 'button', name: String(n) })
const step = (name: string): Target => ({ role: 'button', name })
const current = (n: number) => ({
	target: page(n),
	aria: { 'aria-current': 'page' },
})

export const paginationContract: Contract = {
	component: 'Pagination',
	directions: ['ltr', 'rtl'],
	scenarios: [
		{
			name: 'a named navigation landmark with a list of steps and pages; the gap is hidden',
			source: `${docs}: Accessibility; Tested Behavior ("a named navigation landmark with a list of pages", "Ellipses are hidden from screen readers")`,
			story: 'fluid-pagination--default',
			steps: [
				{
					expect: {
						target: { role: 'navigation', name: 'Pagination' },
						ariaSnapshot: `
- navigation "Pagination":
  - list:
    - listitem:
      - button "Previous page"
    - listitem:
      - button "1"
    - listitem:
      - button "2"
    - listitem:
      - button "3"
    - listitem:
      - button "4"
    - listitem:
      - button "5"
    - listitem
    - listitem:
      - button "10"
    - listitem:
      - button "Next page"
`,
					},
				},
				{ expect: current(4) },
				{ expect: { target: page(5), aria: { 'aria-current': null } } },
			],
		},
		{
			name: 'pressing a page goes there; Enter and Space on a focused page go there',
			source: `${docs}: Tested Behavior ("Pressing a page goes there", "Enter on a focused page", "Space on a focused page")`,
			story: 'fluid-pagination--default',
			steps: [
				{ click: page(5) },
				// The range moves around the pressed page (1 … 4 5 6 … 10), which
				// keeps focus.
				{ expect: { ...current(5), focused: true } },
				{ focus: page(4) },
				{ press: 'Enter' },
				{ expect: { ...current(4), focused: true } },
				{ press: 'Tab' },
				{ expect: { target: page(5), focused: true } },
				{ press: 'Space' },
				{ expect: { ...current(5), focused: true } },
			],
		},
		{
			name: 'Next and Previous step one page; First and Last go to the ends',
			source: `${docs}: Tested Behavior ("Next and Previous step one page", "First and Last go to the ends")`,
			story: 'fluid-pagination--boundaries',
			steps: [
				{ expect: current(1) },
				{ click: step('Next page') },
				{ expect: current(2) },
				{ click: step('Previous page') },
				{ expect: current(1) },
				{ click: step('Last page') },
				{ expect: current(10) },
				{ click: step('First page') },
				{ expect: current(1) },
			],
		},
		{
			name: 'at the first page, First and Previous say they are disabled, stay in the tab order and do nothing',
			source: `${docs}: Tested Behavior ("First and Previous say they're disabled on the first page, and do nothing", "Steps at the ends stay in the tab order")`,
			story: 'fluid-pagination--boundaries',
			steps: [
				{
					expect: {
						target: step('First page'),
						aria: { 'aria-disabled': 'true' },
						disabled: true,
					},
				},
				{
					expect: {
						target: step('Previous page'),
						aria: { 'aria-disabled': 'true' },
					},
				},
				{
					expect: {
						target: step('Next page'),
						aria: { 'aria-disabled': null },
					},
				},
				{ press: 'Tab' },
				{ expect: { target: step('First page'), focused: true } },
				{ press: 'Enter' },
				{ press: 'Tab' },
				{ expect: { target: step('Previous page'), focused: true } },
				{ press: 'Space' },
				{ expect: current(1) },
				{ press: 'Tab' },
				{ expect: { target: page(1), focused: true } },
			],
		},
		{
			name: 'Next onto the last page keeps focus on Next, which then says it is disabled',
			source: `${docs}: Tested Behavior ("Pressing Next onto the last page keeps focus on Next", "Next and Last say they're disabled on the last page")`,
			story: 'fluid-pagination--boundaries',
			steps: [
				{ click: page(1) },
				{ click: step('Last page') },
				{ click: step('Previous page') },
				{ expect: current(9) },
				{ focus: step('Next page') },
				{ press: 'Enter' },
				{ expect: current(10) },
				{
					expect: {
						target: step('Next page'),
						focused: true,
						aria: { 'aria-disabled': 'true' },
					},
				},
				{ press: 'Enter' },
				{ expect: current(10) },
				{
					expect: {
						target: step('Last page'),
						aria: { 'aria-disabled': 'true' },
					},
				},
			],
		},
		{
			name: 'pages and steps are links to their pages with getHref; a step at its end has no href',
			source: `${docs}: Links; Tested Behavior ("With getHref, pages and steps are links to their pages", "A link at an end has no href and says it's disabled")`,
			story: 'fluid-pagination--links',
			steps: [
				{
					expect: {
						target: { role: 'link', name: '2' },
						aria: { href: '#/page/2' },
					},
				},
				{
					expect: {
						target: { role: 'link', name: 'Next page' },
						aria: { href: '#/page/2' },
					},
				},
				{
					expect: {
						target: { role: 'link', name: '1' },
						aria: { 'aria-current': 'page' },
					},
				},
				{
					expect: {
						target: { testId: 'previous-at-end' },
						aria: { href: null, 'aria-disabled': 'true' },
					},
				},
			],
		},
		{
			name: 'a disabled pager: its pages and steps say they are disabled, stay in the tab order and do nothing',
			source: `${docs}: \`disabled\` ("Set \`disabled\` on the root to do the same for every page and step"); the pages keep their names`,
			story: 'fluid-pagination--disabled',
			steps: [
				{
					expect: {
						target: page(5),
						aria: { 'aria-disabled': 'true', tabindex: null },
						disabled: true,
					},
				},
				{
					expect: {
						target: step('Next page'),
						aria: { 'aria-disabled': 'true', tabindex: null },
					},
				},
				// Focused (they stay in the tab order, as a step at its end does),
				// a page and a step do nothing.
				{ focus: page(5) },
				{ press: 'Enter' },
				{ expect: current(4) },
				{ focus: step('Next page') },
				{ press: 'Space' },
				{ expect: current(4) },
			],
		},
	],
}

runContract(paginationContract)
