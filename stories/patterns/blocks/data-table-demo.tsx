import type { JSX } from '@solidjs/web'
import type { RowData } from '@tanstack/table-core'

import { Badge } from '@celados/glaze/badge'
import { IconLock, IconShield, IconTrash } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, onSettled, Show } from 'solid-js'

import {
	createDataTable,
	DataTable,
	DataTableColumnHeader,
	DataTablePagination,
	DataTableSearch,
	DataTableSelectionBar,
	DataTableSpacer,
	DataTableTitle,
	DataTableToolbar,
	DataTableViewOptions,
	createUndoableRows,
	rowActionsColumn,
	selectColumn,
	type DataTableColumn,
	type DataTableColumnDef,
	type DataTableLabels,
} from '../../../patterns/blocks/data-table'
import { Readout } from '../../fluid/input-story'

type Member = {
	id: string
	name: string
	email: string
	role: 'Owner' | 'Admin' | 'Editor' | 'Viewer'
	status: 'Active' | 'Invited' | 'Suspended'
	lastActive: string
}

export const MEMBERS: Member[] = [
	{
		id: '1',
		name: 'Ada Lovelace',
		email: 'ada@example.com',
		role: 'Owner',
		status: 'Active',
		lastActive: '2026-11-28',
	},
	{
		id: '2',
		name: 'Grace Hopper',
		email: 'grace@example.com',
		role: 'Admin',
		status: 'Active',
		lastActive: '2026-11-27',
	},
	{
		id: '3',
		name: 'Alan Turing',
		email: 'alan@example.com',
		role: 'Editor',
		status: 'Active',
		lastActive: '2026-11-25',
	},
	{
		id: '4',
		name: 'Katherine Johnson',
		email: 'katherine@example.com',
		role: 'Editor',
		status: 'Invited',
		lastActive: '2026-11-20',
	},
	{
		id: '5',
		name: 'Edsger Dijkstra',
		email: 'edsger@example.com',
		role: 'Viewer',
		status: 'Active',
		lastActive: '2026-11-19',
	},
	{
		id: '6',
		name: 'Barbara Liskov',
		email: 'barbara@example.com',
		role: 'Admin',
		status: 'Suspended',
		lastActive: '2026-10-30',
	},
	{
		id: '7',
		name: 'Donald Knuth',
		email: 'don@example.com',
		role: 'Viewer',
		status: 'Active',
		lastActive: '2026-11-26',
	},
	{
		id: '8',
		name: 'Margaret Hamilton',
		email: 'margaret@example.com',
		role: 'Editor',
		status: 'Active',
		lastActive: '2026-11-24',
	},
	{
		id: '9',
		name: 'Ken Thompson',
		email: 'ken@example.com',
		role: 'Viewer',
		status: 'Invited',
		lastActive: '2026-11-12',
	},
	{
		id: '10',
		name: 'Frances Allen',
		email: 'frances@example.com',
		role: 'Editor',
		status: 'Active',
		lastActive: '2026-11-22',
	},
	{
		id: '11',
		name: 'John McCarthy',
		email: 'john@example.com',
		role: 'Viewer',
		status: 'Active',
		lastActive: '2026-11-18',
	},
	{
		id: '12',
		name: 'Radia Perlman',
		email: 'radia@example.com',
		role: 'Admin',
		status: 'Active',
		lastActive: '2026-11-21',
	},
]

const ROLE_COLOR = {
	Owner: 'info',
	Admin: 'info',
	Editor: 'success',
	Viewer: 'gray',
} as const
const STATUS_COLOR = {
	Active: 'success',
	Invited: 'warning',
	Suspended: 'danger',
} as const
const MONTHS = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec',
]
const shortDay = (iso: string) => {
	const [, m, d] = iso.split('-').map(Number)
	return `${MONTHS[m! - 1]} ${d}`
}

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 48,
		width: 'min(100%, 760px)',
	},
	page: {
		width: 'min(100%, 760px)',
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
	},
	nowrap: { whiteSpace: 'nowrap' },
	narrow: { width: 'min(100%, 460px)' },
})

const header =
	(title: string) =>
	<T extends RowData>(ctx: { column: DataTableColumn<T> }) => (
		<DataTableColumnHeader<T> column={ctx.column} title={title} />
	)

function memberColumns(actions: {
	update: (ids: string[], change: Partial<Member>, what: string) => void
	remove: (ids: string[]) => void
}): DataTableColumnDef<Member>[] {
	return [
		selectColumn<Member>(),
		{
			accessorKey: 'name',
			header: header('Name'),
			enableHiding: false,
			meta: { lines: 1 },
		},
		{ accessorKey: 'email', header: 'Email', meta: { lines: 1 } },
		{
			accessorKey: 'role',
			header: header('Role'),
			cell: (ctx) => (
				<Badge variant="ghost" color={ROLE_COLOR[ctx.row.original.role]}>
					{ctx.row.original.role}
				</Badge>
			),
		},
		{
			accessorKey: 'status',
			header: header('Status'),
			cell: (ctx) => (
				<Badge variant="ghost" color={STATUS_COLOR[ctx.row.original.status]}>
					{ctx.row.original.status}
				</Badge>
			),
		},
		{
			accessorKey: 'lastActive',
			header: header('Last active'),
			cell: (ctx) => (
				<span {...stylex.attrs(s.nowrap)}>
					{shortDay(ctx.row.original.lastActive)}
				</span>
			),
			meta: { label: 'Last active', align: 'end' },
		},
		rowActionsColumn<Member>((row) => [
			{
				value: 'profile',
				label: 'Open profile',
				href: `#member-${row.original.id}`,
			},
			{
				value: 'admin',
				label: 'Make admin',
				onSelect: () =>
					actions.update(
						[row.original.id],
						{ role: 'Admin' },
						`Made ${row.original.name} an admin`,
					),
			},
			{
				value: 'remove',
				label: 'Remove',
				destructive: true,
				onSelect: () => actions.remove([row.original.id]),
			},
		]),
	]
}

export type TeamTableProps = {
	initial?: Member[]
	pageSize?: number
	selected?: string[]
	loading?: boolean
	sorted?: boolean
	search?: string
	/** A 460px column, so the table scrolls sideways under its frozen columns. */
	narrow?: boolean
	maxHeight?: number
	resizeColumns?: boolean
	/** The parts' words; a Chinese app passes `zhCNLabels`. */
	labels?: Partial<DataTableLabels>
	/** Shows which row Enter or a click opened. */
	openable?: boolean
	/**
	 * A live query: every second the rows come back as new objects (as Convex
	 * returns them), Ada's last active day flipping, the rest equal.
	 */
	live?: boolean
}

/**
 * Replaces every row with a new, equal object each second while `on`, and
 * hands `change` the tick to vary a row; counts the updates.
 */
function liveRows<T>(
	rows: () => readonly T[],
	on: () => boolean | undefined,
	change: (row: T, tick: number) => T = (row) => ({ ...row }),
) {
	const [tick, setTick] = createSignal(0)
	onSettled(() => {
		if (!on()) return
		const timer = setInterval(() => setTick((t) => t + 1), 1000)
		return () => clearInterval(timer)
	})
	const data = createMemo(() => {
		const n = tick()
		return n === 0 ? rows() : rows().map((row) => change(row, n))
	})
	return { data, tick }
}

/** The team table: select people and act on them, search, hide columns, page. */
export function TeamTable(props: TeamTableProps): JSX.Element {
	// Every change is a step ⌘Z takes back (focus in the table).
	const history = createUndoableRows(props.initial ?? MEMBERS, {
		getId: (m) => m.id,
	})
	const last = () => history.lastStep() ?? ''
	const [opened, setOpened] = createSignal('')
	const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`
	const update = (ids: string[], change: Partial<Member>, what: string) =>
		history.apply(what, (old) =>
			old.map((m) => (ids.includes(m.id) ? { ...m, ...change } : m)),
		)
	const remove = (ids: string[]) =>
		history.remove(ids, `Removed ${people(ids.length)}`)
	const live = liveRows(
		history.rows,
		() => props.live,
		(m, tick) => ({
			...m,
			lastActive: m.id === '1' && tick % 2 === 1 ? '2026-11-29' : m.lastActive,
		}),
	)
	const dt = createDataTable({
		// `undefined` while loading: the rows aren't known yet.
		data: () => (props.loading ? undefined : live.data()),
		labels: props.labels,
		columns: memberColumns({ update, remove }),
		pageSize: props.pageSize ?? 8,
		getRowId: (m) => m.id,
		initialState: {
			rowSelection: Object.fromEntries(
				(props.selected ?? []).map((id) => [id, true]),
			),
			sorting: props.sorted ? [{ id: 'name', desc: false }] : [],
			globalFilter: props.search ?? '',
		},
	})
	return (
		<div {...stylex.attrs(s.page, props.narrow && s.narrow)}>
			<DataTableToolbar>
				<DataTableTitle as="h3">Team</DataTableTitle>
				<DataTableSpacer />
				<DataTableViewOptions table={dt} />
				<DataTableSearch
					table={dt}
					placeholder={props.labels ? undefined : 'Search people…'}
				/>
			</DataTableToolbar>
			<DataTable
				table={dt}
				aria-label="Team"
				maxHeight={props.maxHeight}
				resizeColumns={props.resizeColumns}
				onUndo={history.undo}
				onRedo={history.redo}
				onRowClick={
					props.openable ? (row) => setOpened(row.original.name) : undefined
				}
				empty={{
					title: 'No one on the team yet',
					description: 'Invite someone to get started.',
				}}
				emptySearch={{
					title: 'No one matches',
					description: 'Try a name, an email or a role.',
				}}
			/>
			<DataTableSelectionBar
				table={dt}
				actions={(rows) => {
					const ids = rows.map((r) => r.original.id)
					return [
						{
							value: 'admin',
							label: 'Make admins',
							icon: IconShield,
							onSelect: () =>
								update(
									ids,
									{ role: 'Admin' },
									`Made ${people(ids.length)} admins`,
								),
						},
						{
							value: 'suspend',
							label: 'Suspend',
							icon: IconLock,
							onSelect: () =>
								update(
									ids,
									{ status: 'Suspended' },
									`Suspended ${people(ids.length)}`,
								),
						},
						{
							value: 'remove',
							label: 'Remove from team',
							icon: IconTrash,
							destructive: true,
							onSelect: () => {
								remove(ids)
								dt.table.resetRowSelection()
							},
						},
					]
				}}
			/>
			<DataTablePagination table={dt} pageSizes={[]} />
			<Show when={props.live}>
				<Readout name="updates" label="Live updates">
					{live.tick()}
				</Readout>
			</Show>
			<Readout name="last-action">{last()}</Readout>
			<Readout name="opened">{opened()}</Readout>
		</div>
	)
}

// ── Tasks: editable cells ──

type Task = {
	id: string
	title: string
	status: 'todo' | 'doing' | 'done'
	points: number | null
	urgent: boolean
}

export const TASKS: Task[] = [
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

/**
 * Tasks edited in place: click a cell (or Enter on a row) to edit, Enter or
 * Escape to leave, ⌘Z / ⇧⌘Z in the table to undo and redo.
 */
export function TasksTable(props: { live?: boolean }): JSX.Element {
	const history = createUndoableRows(TASKS, { getId: (t) => t.id })
	const live = liveRows(history.rows, () => props.live)
	const dt = createDataTable({
		data: live.data,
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
			<Readout name="undo" label="Undo">
				{history.lastStep() ?? 'Nothing to undo'}
			</Readout>
			<Readout name="tasks">
				{history
					.rows()
					.map((t) => `${t.title}|${t.status}|${t.points ?? ''}|${t.urgent}`)
					.join(';')}
			</Readout>
		</div>
	)
}

/** Both tables on a live query, one above the other. */
export function LiveTables(): JSX.Element {
	return (
		<div {...stylex.attrs(s.stack)}>
			<TeamTable live />
			<TasksTable live />
		</div>
	)
}
