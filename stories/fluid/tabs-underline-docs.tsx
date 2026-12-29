import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { TabsVariant } from '../../src/components/tabs'

import {
	IconLayoutGrid,
	IconListTodo,
	IconMessageSquare,
	IconShield,
	IconUsers,
} from '../../src/components/icons'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '../../src/components/table'
import { Tabs, TabsList, TabsPanel, TabsTab } from '../../src/components/tabs'
import { colors, font, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'

// Glaze-only sections of the Tabs page: the `underline` variant (no FF
// counterpart; beUI's Tabs "Underline" is the shape) and switching variants on
// one instance. Underline is for page- and panel-level navigation; subtle (the
// default) for compact and toolbar contexts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
	panel: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.body,
		lineHeight: 1.5,
		color: colors.mutedForeground,
	},
	heading: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.heading,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		color: colors.foreground,
	},
	row: { display: 'flex', gap: 8 },
	caption: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.caption,
		lineHeight: 1.5,
		color: colors.mutedForeground,
	},
})

const items = [
	{ value: 'overview', label: 'Overview', icon: IconLayoutGrid },
	{ value: 'tasks', label: 'Tasks', icon: IconListTodo },
	{ value: 'discussion', label: 'Discussion', icon: IconMessageSquare },
	{ value: 'members', label: 'Members', icon: IconUsers },
] as const

function Frame(props: {
	width?: number
	children: import('@solidjs/web').JSX.Element
}) {
	return (
		<div style={{ width: `${props.width ?? 560}px` }}>
			<div {...stylex.props(s.column)}>{props.children}</div>
		</div>
	)
}

/** "Underline": text tabs over a hairline; the underline slides. */
export function TabsUnderlineExample(props: { icons?: boolean }) {
	return (
		<Frame>
			<Tabs variant="underline" defaultValue="overview">
				<TabsList aria-label="Project">
					<For each={items}>
						{(item) => (
							<TabsTab
								value={item.value}
								label={item.label}
								icon={props.icons ? item.icon : undefined}
							/>
						)}
					</For>
				</TabsList>
				<For each={items}>
					{(item) => (
						<TabsPanel value={item.value}>
							<p {...stylex.props(s.panel)} style={{ 'padding-top': '16px' }}>
								{item.label} content.
							</p>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</Frame>
	)
}

const people = [
	['Ava Chen', 'ava@acme.dev', 'Owner'],
	['Liam Park', 'liam@acme.dev', 'Admin'],
	['Noah Silva', 'noah@acme.dev', 'Member'],
	['Mia Rossi', 'mia@acme.dev', 'Member'],
] as const
const teams = [
	['Design', '4 members', 'Ava Chen'],
	['Platform', '7 members', 'Liam Park'],
	['Growth', '3 members', 'Mia Rossi'],
] as const
const roles = [
	['Owner', 'Billing, members and every project'],
	['Admin', 'Members and every project'],
	['Member', 'Projects they are added to'],
] as const

function DataTable(props: {
	label: string
	columns: readonly string[]
	rows: readonly (readonly string[])[]
}) {
	return (
		<Table aria-label={props.label}>
			<TableHeader>
				<TableRow>
					<For each={props.columns}>
						{(column) => <TableHead>{column}</TableHead>}
					</For>
				</TableRow>
			</TableHeader>
			<TableBody>
				<For each={props.rows}>
					{(row, index) => (
						<TableRow index={index()}>
							<For each={row}>{(cell) => <TableCell>{cell}</TableCell>}</For>
						</TableRow>
					)}
				</For>
			</TableBody>
		</Table>
	)
}

/**
 * "Page-level": the underline variant as a settings page's section navigation,
 * with the section's table below it.
 */
export function TabsUnderlinePageExample() {
	return (
		<Frame width={640}>
			<h2 {...stylex.props(s.heading)}>Workspace settings</h2>
			<Tabs variant="underline" defaultValue="members">
				<TabsList aria-label="Workspace settings">
					<TabsTab value="members" label="Members" icon={IconUsers} />
					<TabsTab value="teams" label="Teams" icon={IconLayoutGrid} />
					<TabsTab
						value="roles"
						label="Roles & permissions"
						icon={IconShield}
					/>
				</TabsList>
				<TabsPanel value="members">
					<div style={{ 'padding-top': '16px' }}>
						<DataTable
							label="Members"
							columns={['Name', 'Email', 'Role']}
							rows={people}
						/>
					</div>
				</TabsPanel>
				<TabsPanel value="teams">
					<div style={{ 'padding-top': '16px' }}>
						<DataTable
							label="Teams"
							columns={['Team', 'Size', 'Lead']}
							rows={teams}
						/>
					</div>
				</TabsPanel>
				<TabsPanel value="roles">
					<div style={{ 'padding-top': '16px' }}>
						<DataTable
							label="Roles"
							columns={['Role', 'Can manage']}
							rows={roles}
						/>
					</div>
				</TabsPanel>
			</Tabs>
		</Frame>
	)
}

const variants: readonly TabsVariant[] = ['subtle', 'underline']

/** One instance switching `variant`: selection and keys carry over. */
export function TabsVariantSwitchExample() {
	const [variant, setVariant] = createSignal<TabsVariant>('subtle')
	const [value, setValue] = createSignal('overview')
	return (
		<Frame>
			<div {...stylex.props(s.row)} data-testid="variant-switch">
				<For each={variants}>
					{(name) => (
						<button
							type="button"
							aria-pressed={variant() === name ? 'true' : 'false'}
							onClick={() => setVariant(name)}
							{...button({
								variant: variant() === name ? 'primary' : 'secondary',
								size: 'compact',
							})}
						>
							{name}
						</button>
					)}
				</For>
			</div>
			<Tabs
				variant={variant()}
				value={value()}
				onValueChange={(next) => next !== null && setValue(next)}
			>
				<TabsList aria-label="Project">
					<For each={items}>
						{(item) => (
							<TabsTab value={item.value} label={item.label} icon={item.icon} />
						)}
					</For>
				</TabsList>
			</Tabs>
			<p {...stylex.props(s.caption)}>
				{variant()} · {value()}
			</p>
		</Frame>
	)
}
