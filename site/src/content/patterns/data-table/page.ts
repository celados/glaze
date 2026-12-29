import source0 from '~/patterns/blocks/data-table?pattern'

import type { DocPageData } from '../../types'

import Tasks from './examples/tasks'
import tasksCode from './examples/tasks.tsx?code'
import Team from './examples/team'
import teamCode from './examples/team.tsx?code'

const page: DocPageData = {
	intro: `\`createDataTable\` builds the table model from \`data\` (an accessor; \`undefined\` while loading), \`columns\`, \`pageSize\` and \`getRowId\`; the parts read it: \`DataTable\` draws it, \`DataTableToolbar\` with \`DataTableTitle\`, \`DataTableSearch\` and \`DataTableViewOptions\` sits above, \`DataTableSelectionBar\` and \`DataTablePagination\` below. \`selectColumn()\` and \`rowActionsColumn()\` are ready-made columns; \`createUndoableRows\` keeps an undo history that ⌘Z and ⇧⌘Z walk while focus is in the table.

The folder's \`README.md\` is the full guide (columns, editing, frozen columns, labels for other languages); it needs \`@tanstack/table-core\` v9.`,
	sections: [
		{
			title: 'Team',
			text: `Select rows to get the selection bar, search across every column, hide columns from the view menu, sort from a header, act on one row from its menu. Every change is a step ⌘Z takes back.`,
			example: { Component: Team, code: teamCode },
		},
		{
			title: 'Editable cells',
			text: `A column’s \`meta.editor\` (\`text\`, \`number\`, \`checkbox\` or \`{ type: "select", options }\`) makes its cells editable: click a cell, or Enter on a row, then Enter or Escape to leave. \`onCellEdit\` receives the change; here it goes into the undo history.`,
			example: { Component: Tasks, code: tasksCode },
		},
	],
	source: source0,
}

export default page
