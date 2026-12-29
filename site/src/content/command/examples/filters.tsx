import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Command,
	CommandEmpty,
	CommandFilters,
	CommandInput,
	CommandList,
	type CommandData,
	type CommandDataItem,
} from '@celados/glaze/command'
import {
	IconCalendar,
	IconClock,
	IconHome,
	IconImage,
	IconInbox,
	IconLink,
	IconMessageCircle,
	IconMoon,
	IconPlus,
	IconRocket,
	IconSearch,
	IconSettings,
	IconSquareLibrary,
	IconStar,
	IconUsers,
} from '@celados/glaze/icons'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { toast } from '@celados/glaze/toast'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	// The panel is yours: 520 by at most 360, and the list fills what the
	// field leaves.
	panel: { width: '100%', maxWidth: 520, maxHeight: 360 },
	list: { flexGrow: 1, minHeight: 0, maxHeight: 'none' },
})

/** A command: its row, plus the group it lists under. */
type Row = CommandDataItem & {
	icon: IconComponent
	description?: string
	group: string
}

const commands: Row[] = [
	{
		value: 'new-file',
		label: 'New file',
		description: 'Blank document',
		icon: IconPlus,
		group: 'Actions',
		shortcut: 'mod+n',
		keywords: ['create', 'document'],
	},
	{
		value: 'search',
		label: 'Search everywhere',
		description: 'Files, people, messages',
		icon: IconSearch,
		group: 'Actions',
		shortcut: 'mod+shift+f',
		keywords: ['find'],
	},
	{
		value: 'theme',
		label: 'Toggle dark mode',
		description: 'System, light, or dark',
		icon: IconMoon,
		group: 'Actions',
		shortcut: 'mod+shift+l',
		keywords: ['appearance', 'theme'],
	},
	{
		value: 'copy-link',
		label: 'Copy link',
		description: 'To this page',
		icon: IconLink,
		group: 'Actions',
		shortcut: 'mod+shift+c',
		keywords: ['share', 'url'],
	},
	{
		value: 'invite',
		label: 'Invite people',
		description: 'Send an email invite',
		icon: IconUsers,
		group: 'Actions',
		keywords: ['team', 'member'],
	},
	{
		value: 'export',
		label: 'Export as PDF',
		description: 'Pro plan',
		icon: IconImage,
		group: 'Actions',
		keywords: ['download'],
		disabled: true,
	},
	{
		value: 'home',
		label: 'Home',
		icon: IconHome,
		group: 'Go to',
	},
	{
		value: 'inbox',
		label: 'Inbox',
		description: '3 unread',
		icon: IconInbox,
		group: 'Go to',
		keywords: ['mail', 'notifications'],
	},
	{
		value: 'calendar',
		label: 'Calendar',
		description: 'Today',
		icon: IconCalendar,
		group: 'Go to',
		keywords: ['events', 'schedule'],
	},
	{
		value: 'starred',
		label: 'Starred',
		icon: IconStar,
		group: 'Go to',
		keywords: ['favorites'],
	},
	{
		value: 'recent',
		label: 'Recent',
		description: 'Last 7 days',
		icon: IconClock,
		group: 'Go to',
		keywords: ['history'],
	},
	{
		value: 'settings',
		label: 'Settings',
		description: 'Account and workspace',
		icon: IconSettings,
		group: 'Go to',
		shortcut: 'mod+,',
		keywords: ['preferences'],
	},
	{
		value: 'docs',
		label: 'Documentation',
		icon: IconSquareLibrary,
		group: 'Help',
		keywords: ['help', 'guide'],
	},
	{
		value: 'whats-new',
		label: "What's new",
		description: 'Release notes',
		icon: IconRocket,
		group: 'Help',
		keywords: ['changelog', 'updates'],
	},
	{
		value: 'support',
		label: 'Contact support',
		description: 'Reply within a day',
		icon: IconMessageCircle,
		group: 'Help',
		keywords: ['help', 'chat'],
	},
]

/** Rows as groups, in the order the groups first appear. */
const grouped = (rows: Row[]): CommandData =>
	[...new Set(rows.map((row) => row.group))].map((label) => ({
		type: 'group' as const,
		label,
		items: rows.filter((row) => row.group === label),
	}))

const run = (value: string) =>
	toast(`Ran “${commands.find((row) => row.value === value)?.label}”`)

const types = [
	{ value: 'all', label: 'All types' },
	{ value: 'Actions', label: 'Actions' },
	{ value: 'Go to', label: 'Go to' },
	{ value: 'Help', label: 'Help' },
]

const sorts = [
	{ value: 'default', label: 'Default order' },
	{ value: 'az', label: 'A to Z' },
]

export default function FiltersDemo() {
	const [type, setType] = createSignal<string | null>('all')
	const [sort, setSort] = createSignal<string | null>('default')
	const visible = () => {
		const rows =
			type() === 'all'
				? commands
				: commands.filter((row) => row.group === type())
		return sort() === 'az'
			? [...rows].sort((a, b) => a.label!.localeCompare(b.label!))
			: rows
	}
	return (
		<Command items={grouped(visible())} onAction={run} styles={s.panel}>
			<CommandInput
				aria-label="Search commands"
				placeholder="Type a command or search…"
			/>
			{/* A frameless bar under the field: its controls render compact. */}
			<CommandFilters>
				<Select items={types} value={type()} onValueChange={setType}>
					<SelectTrigger variant="borderless" aria-label="Type" />
					<SelectContent />
				</Select>
				<Select items={sorts} value={sort()} onValueChange={setSort}>
					<SelectTrigger variant="borderless" aria-label="Sort" />
					<SelectContent />
				</Select>
			</CommandFilters>
			<CommandEmpty>No results.</CommandEmpty>
			<CommandList styles={s.list} />
		</Command>
	)
}
