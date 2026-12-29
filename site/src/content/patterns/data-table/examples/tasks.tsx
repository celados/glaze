import type { RowData } from '@tanstack/table-core'

import { Badge } from '@celados/glaze/badge'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import {
	createDataTable,
	createUndoableRows,
	DataTable,
	DataTableColumnHeader,
	DataTableTitle,
	DataTableToolbar,
	type DataTableColumn,
	type DataTableColumnDef,
} from '~/patterns/blocks/data-table'

type Task = {
	id: string
	title: string
	status: 'todo' | 'doing' | 'done'
	points: number | null
	urgent: boolean
}

const TASKS: Task[] = [
	{
		id: 't1',
		title: 'Write the onboarding guide',
		status: 'doing',
		points: 3,
		urgent: true,
	},
	{
		id: 't2',
		title: 'Review the pricing page',
		status: 'todo',
		points: 2,
		urgent: false,
	},
	{
		id: 't3',
		title: 'Fix the export timeout',
		status: 'doing',
		points: 5,
		urgent: true,
	},
	{
		id: 't4',
		title: 'Plan the Q1 roadmap',
		status: 'todo',
		points: 8,
		urgent: false,
	},
	{
		id: 't5',
		title: 'Ship the dark theme',
		status: 'done',
		points: 3,
		urgent: false,
	},
	{
		id: 't6',
		title: 'Answer the support queue',
		status: 'done',
		points: 1,
		urgent: false,
	},
]

const STATUS_OPTIONS = [
	{ value: 'todo', label: 'To do' },
	{ value: 'doing', label: 'In progress' },
	{ value: 'done', label: 'Done' },
]
const TASK_COLOR = { todo: 'gray', doing: 'info', done: 'success' } as const

const header =
	(title: string) =>
	<T extends RowData>(ctx: { column: DataTableColumn<T> }) => (
		<DataTableColumnHeader<T> column={ctx.column} title={title} />
	)

const taskColumns: DataTableColumnDef<Task>[] = [
	{
		accessorKey: 'title',
		header: header('Title'),
		meta: { label: 'Title', editor: 'text', width: '45%' },
	},
	{
		accessorKey: 'status',
		header: header('Status'),
		cell: (ctx) => (
			<Badge variant="ghost" color={TASK_COLOR[ctx.row.original.status]}>
				{STATUS_OPTIONS.find((o) => o.value === ctx.row.original.status)?.label}
			</Badge>
		),
		meta: {
			label: 'Status',
			editor: { type: 'select', options: STATUS_OPTIONS },
		},
	},
	{
		accessorKey: 'points',
		header: header('Points'),
		meta: { label: 'Points', editor: 'number', align: 'end' },
	},
	{
		accessorKey: 'urgent',
		header: 'Urgent',
		enableSorting: false,
		meta: { editor: 'checkbox' },
	},
]

const s = stylex.create({
	page: {
		width: 'min(100%, 760px)',
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
	},
	status: {
		minHeight: 20,
		margin: 0,
		fontSize: 13,
		color: colors.mutedForeground,
	},
})

/**
 * Tasks edited in place: click a cell (or Enter on a row) to edit, Enter or
 * Escape to leave, ⌘Z / ⇧⌘Z in the table to undo and redo.
 */
export default function DataTableTasks() {
	const history = createUndoableRows(TASKS, { getId: (t) => t.id })
	const dt = createDataTable({
		data: history.rows,
		columns: taskColumns,
		getRowId: (t) => t.id,
	})
	return (
		<div {...stylex.attrs(s.page)}>
			<DataTableToolbar>
				<DataTableTitle as="h3">Tasks</DataTableTitle>
			</DataTableToolbar>
			<DataTable
				table={dt}
				aria-label="Tasks"
				onCellEdit={(edit) =>
					history.edit(
						edit.row.id,
						{ [edit.columnId]: edit.value } as Partial<Task>,
						`Edited ${edit.columnId}`,
					)
				}
				onUndo={history.undo}
				onRedo={history.redo}
			/>
			<p {...stylex.attrs(s.status)}>
				{history.lastStep() ?? 'Nothing to undo'}
			</p>
		</div>
	)
}
