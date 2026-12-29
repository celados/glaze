import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandGroupLabel,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator,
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
import { For } from 'solid-js'

const s = stylex.create({
	// The panel is yours: 520 by at most 360, and the list fills what the
	// field leaves.
	panel: { width: '100%', maxWidth: 520, maxHeight: 360 },
	list: { flexGrow: 1, minHeight: 0, maxHeight: 'none' },
})

/** A command: its row, plus the group it lists under. */
type Row = CommandDataItem & { icon: IconComponent; group: string }

const commands: Row[] = [
	{
		value: 'new-file',
		label: 'New file',
		icon: IconPlus,
		group: 'Actions',
		keywords: ['create', 'document'],
	},
	{
		value: 'search',
		label: 'Search everywhere',
		icon: IconSearch,
		group: 'Actions',
		keywords: ['find'],
	},
	{
		value: 'theme',
		label: 'Toggle dark mode',
		icon: IconMoon,
		group: 'Actions',
		keywords: ['appearance', 'theme'],
	},
	{
		value: 'copy-link',
		label: 'Copy link',
		icon: IconLink,
		group: 'Actions',
		keywords: ['share', 'url'],
	},
	{
		value: 'invite',
		label: 'Invite people',
		icon: IconUsers,
		group: 'Actions',
		keywords: ['team', 'member'],
	},
	{
		value: 'export',
		label: 'Export as PDF',
		icon: IconImage,
		group: 'Actions',
		keywords: ['download'],
		disabled: true,
	},
	{ value: 'home', label: 'Home', icon: IconHome, group: 'Go to' },
	{
		value: 'inbox',
		label: 'Inbox',
		icon: IconInbox,
		group: 'Go to',
		keywords: ['mail', 'notifications'],
	},
	{
		value: 'calendar',
		label: 'Calendar',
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
		icon: IconClock,
		group: 'Go to',
		keywords: ['history'],
	},
	{
		value: 'settings',
		label: 'Settings',
		icon: IconSettings,
		group: 'Go to',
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
		icon: IconRocket,
		group: 'Help',
		keywords: ['changelog', 'updates'],
	},
	{
		value: 'support',
		label: 'Contact support',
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

const icons = new Map(commands.map((row) => [row.value, row.icon]))

/** The visible commands, ranked by the search, as rows with their icons. */
function Rows(props: { items: CommandData }) {
	return (
		<For each={props.items}>
			{(entry) =>
				typeof entry !== 'string' && 'type' in entry ? (
					entry.type === 'group' ? (
						<CommandGroup>
							<CommandGroupLabel>{entry.label}</CommandGroupLabel>
							<Rows items={entry.items} />
						</CommandGroup>
					) : (
						<CommandSeparator />
					)
				) : (
					typeof entry !== 'string' && (
						<CommandItem
							value={entry.value}
							label={entry.label}
							icon={icons.get(entry.value)}
							keywords={entry.keywords}
							shortcut={entry.shortcut}
							disabled={entry.disabled}
						/>
					)
				)
			}
		</For>
	)
}

const run = (value: string) =>
	toast(`Ran “${commands.find((row) => row.value === value)?.label}”`)

export default function CommandBasic() {
	return (
		<Command items={grouped(commands)} onAction={run} styles={s.panel}>
			<CommandInput
				aria-label="Search commands"
				placeholder="Type a command or search…"
			/>
			<CommandEmpty>No results.</CommandEmpty>
			<CommandList styles={s.list}>
				{(state) => <Rows items={state.items} />}
			</CommandList>
		</Command>
	)
}
