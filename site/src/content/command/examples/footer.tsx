import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Command,
	CommandEmpty,
	CommandFooter,
	CommandInput,
	CommandList,
	CommandTabs,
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
	action?: string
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
		action: 'Go to Home',
	},
	{
		value: 'inbox',
		label: 'Inbox',
		description: '3 unread',
		icon: IconInbox,
		group: 'Go to',
		action: 'Go to Inbox',
		keywords: ['mail', 'notifications'],
	},
	{
		value: 'calendar',
		label: 'Calendar',
		description: 'Today',
		icon: IconCalendar,
		group: 'Go to',
		action: 'Go to Calendar',
		keywords: ['events', 'schedule'],
	},
	{
		value: 'starred',
		label: 'Starred',
		icon: IconStar,
		group: 'Go to',
		action: 'Go to Starred',
		keywords: ['favorites'],
	},
	{
		value: 'recent',
		label: 'Recent',
		description: 'Last 7 days',
		icon: IconClock,
		group: 'Go to',
		action: 'Go to Recent',
		keywords: ['history'],
	},
	{
		value: 'settings',
		label: 'Settings',
		description: 'Account and workspace',
		icon: IconSettings,
		group: 'Go to',
		action: 'Go to Settings',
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

// Listed first, under "Recent", while nothing is typed; a suggested row
// leaves its own group, so nothing repeats.
const suggestions = ['calendar', 'new-file', 'settings']

const recent: CommandData = [
	{
		type: 'group',
		label: 'Recent',
		items: suggestions.map((value) =>
			commands.find((row) => row.value === value)!,
		),
	},
	...grouped(commands.filter((row) => !suggestions.includes(row.value))),
]

const tabs = [
	{ value: 'all', label: 'All' },
	{ value: 'Actions', label: 'Actions' },
	{ value: 'Go to', label: 'Go to' },
	{ value: 'Help', label: 'Help' },
]

export default function FooterDemo() {
	const [tab, setTab] = createSignal('all')
	const visible = () =>
		tab() === 'all' ? commands : commands.filter((row) => row.group === tab())
	return (
		<Command
			items={grouped(visible())}
			emptyItems={tab() === 'all' ? recent : undefined}
			autoHighlight
			onAction={run}
			styles={s.panel}
		>
			<CommandInput
				aria-label="Search commands"
				placeholder="Type a command or search…"
			/>
			<CommandTabs tabs={tabs} value={tab()} onValueChange={setTab} />
			<CommandEmpty>No results.</CommandEmpty>
			<CommandList styles={s.list} />
			{/* Select ↑↓, Tabs ← → (tabs are mounted), and ↵ named after the
			    highlighted row: its action, or its label. */}
			<CommandFooter />
		</Command>
	)
}
