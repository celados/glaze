import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Compact from './examples/compact'
import compact from './examples/compact.tsx?code'
import Empty from './examples/empty'
import empty from './examples/empty.tsx?code'

const page: DocPageData = {
	intro:
		'A plain HTML table with one fluid hover highlight drawn behind all of it. Body rows opt in by passing `index`; header rows leave it out, so they never light up. Sorting, selection and editing are not built in: compose them in the cells.',
	sections: [
		{
			title: 'Basic',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Empty',
			text: '`TableEmpty` stands in for the body rows when there are none: what belongs here, how rows get here, and the control that creates the first one. It holds the height of `rows` body rows, so the first rows arriving do not shift what sits below.',
			example: { Component: Empty, code: empty },
		},
		{
			title: 'Compact',
			text: '`size` pins every row to one density step; omitted, the rows follow the size theme. A ghost `Badge` lines its dot up with the column edge.',
			example: { Component: Compact, code: compact },
		},
	],
	design: `- Row hover is the shared fluid-hover highlight, drawn once behind the whole table and gliding from row to row.
- Each row draws only its bottom border. On the lit row the rule above and the rule below fade out, so the highlight reads as one clean pill instead of a band crossed by rules.
- Borders never pop: they fade between the accent at 40% and transparent over 80ms.
- Cell text lifts from muted to foreground on the lit row, over the same 80ms.
- Header rows are semibold and body rows normal, through the variable font's weight axis.
- Rows sit on the size ladder, 36px by default and 28px compact, from the cells' padding plus the line box.`,
	api: [
		{
			name: 'Table',
			description:
				'A `<table>` in a positioned wrapper that holds the highlight; native attributes land on the table.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the rows to one density step (36px or 28px); omitted, the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the table, composed after Glaze's.",
				},
			],
		},
		{
			name: 'TableRow',
			props: [
				{
					name: 'index',
					type: 'number',
					description:
						"The row's place for the hover highlight. Body rows pass it; header rows omit it.",
				},
			],
		},
		{
			name: 'TableHead, TableCell',
			props: [
				{
					name: 'colSpan',
					type: 'number',
					description: "The cell's `colspan`.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the cell, composed after Glaze's.",
				},
			],
		},
		{
			name: 'TableEmpty',
			props: [
				{
					name: 'columns',
					type: 'number',
					description: "The table's column count, so the message spans it.",
				},
				{
					name: 'title',
					type: 'JSX.Element',
					description: 'One short line saying what belongs here.',
				},
				{
					name: 'description',
					type: 'JSX.Element',
					description: 'One line on how rows get here.',
				},
				{
					name: 'action',
					type: 'JSX.Element',
					description: 'The control that creates the first row.',
				},
				{
					name: 'rows',
					type: 'number',
					default: '3',
					description: 'The height to hold, in body rows.',
				},
			],
		},
	],
}

export default page
