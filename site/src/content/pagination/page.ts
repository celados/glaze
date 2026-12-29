import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Compact from './examples/compact'
import compact from './examples/compact.tsx?code'
import Data from './examples/data'
import data from './examples/data.tsx?code'
import Links from './examples/links'
import links from './examples/links.tsx?code'
import Steps from './examples/steps'
import steps from './examples/steps.tsx?code'

const page: DocPageData = {
	intro:
		"A pager moves through pages of results. It knows the page count and the current page; the app fetches and slices the data. `PaginationList`'s children are a function of its state, whose `items` are the pages to show (numbers) and the gaps between them (strings).",
	sections: [
		{
			title: 'Basic',
			text: 'Previous, the range of pages, Next. `pageCount` sets how many pages there are; one page shows on each side of the current one and at each end (`siblings`, `boundaries`), and a gap of more than one page becomes an ellipsis.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'First, last and labels',
			text: '`PaginationFirst` and `PaginationLast` jump to the ends. A step with a `label` shows it beside its glyph; without one it is a glyph-only button named "Previous page", "Next page" and so on.',
			example: { Component: Steps, code: steps },
		},
		{
			title: 'Compact',
			text: "`PaginationPageText` puts the page as the app's own text between the steps. `total` and `pageSize` give the page count.",
			example: { Component: Compact, code: compact },
		},
		{
			title: 'Over data',
			text: "`page` and `onPageChange` hold the current page; the app shows that page's slice.",
			example: { Component: Data, code: data },
		},
		{
			title: 'Links',
			text: "`getHref` turns the pages and steps into links, for a page number kept in the URL. A router link goes in each part's `render`.",
			example: { Component: Links, code: links },
		},
	],
	design: `- Fluid Functionalism has no pager; Glaze draws its pages as FF's subtle tabs: standalone square cells on the control height, the current page on the active tint.
- The hover tint is one surface gliding between the pages, following the pointer and keyboard focus; each cell draws its own current tint and focus ring.
- The steps are ghost icon buttons, their chevrons mirrored right to left.
- Labels fade their color over 80ms, as the tabs' do.
- A disabled pager dims to 50% and takes no pointer input.`,
	api: [
		{
			name: 'Pagination',
			sdk: 'pagination',
			description:
				'Each part takes its own `aria-label`, which is how an app localises the names: the landmark ("Pagination"), each page (its number), each step.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the pager to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'PaginationLink',
			sdk: 'pagination',
			description:
				'A page: its number in a square cell that does not widen when it becomes current. Named by its number unless `aria-label` names it.',
			props: [
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze draws the number. `PaginationEllipsis` withholds them too and draws the dots.',
				},
			],
		},
		{
			name: 'PaginationPrevious',
			sdk: 'pagination',
			description:
				'`PaginationNext`, `PaginationFirst` and `PaginationLast` take the same props.',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						'A text label beside the glyph; it names the step. Omitted, the step is glyph-only and named "Previous page" ("Next page", "First page", "Last page").',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description:
						'The glyph; each step has a default, mirrored right to left.',
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze lays out the step.',
				},
			],
		},
	],
}

export default page
