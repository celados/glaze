import type { RowData } from '@tanstack/table-core'

import { Badge } from '@celados/glaze/badge'
import { IconLock, IconShield, IconTrash } from '@celados/glaze/icons'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import {
	createDataTable,
	createUndoableRows,
	DataTable,
	DataTableColumnHeader,
	DataTablePagination,
	DataTableSearch,
	DataTableSelectionBar,
	DataTableSpacer,
	DataTableTitle,
	DataTableToolbar,
	DataTableViewOptions,
	rowActionsColumn,
	selectColumn,
	type DataTableColumn,
	type DataTableColumnDef,
} from '~/patterns/blocks/data-table'

type Member = {
	id: string
	name: string
	email: string
	role: 'Owner' | 'Admin' | 'Editor' | 'Viewer'
	status: 'Active' | 'Invited' | 'Suspended'
	lastActive: string
}

const MEMBERS: Member[] = [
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
	page: {
		width: 'min(100%, 760px)',
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
	},
	nowrap: { whiteSpace: 'nowrap' },
	status: {
		minHeight: 20,
		margin: 0,
		fontSize: 13,
		color: colors.mutedForeground,
	},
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

/** Select people and act on them, search, hide columns, page; ⌘Z undoes. */
export default function DataTableTeam() {
	// Every change is a step ⌘Z takes back (focus in the table).
	const history = createUndoableRows(MEMBERS, { getId: (m) => m.id })
	const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`
	const update = (ids: string[], change: Partial<Member>, what: string) =>
		history.apply(what, (old) =>
			old.map((m) => (ids.includes(m.id) ? { ...m, ...change } : m)),
		)
	const remove = (ids: string[]) =>
		history.remove(ids, `Removed ${people(ids.length)}`)
	const dt = createDataTable({
		data: history.rows,
		columns: memberColumns({ update, remove }),
		pageSize: 8,
		getRowId: (m) => m.id,
	})
	return (
		<div {...stylex.attrs(s.page)}>
			<DataTableToolbar>
				<DataTableTitle as="h3">Team</DataTableTitle>
				<DataTableSpacer />
				<DataTableViewOptions table={dt} />
				<DataTableSearch table={dt} placeholder="Search people…" />
			</DataTableToolbar>
			<DataTable
				table={dt}
				aria-label="Team"
				onUndo={history.undo}
				onRedo={history.redo}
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
			<p {...stylex.attrs(s.status)}>{history.lastStep() ?? ''}</p>
		</div>
	)
}
