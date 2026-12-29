import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandList,
	type CommandData,
	type CommandDataItem,
} from '@celados/glaze/command'
import { Dialog, DialogBackdrop, DialogContent } from '@celados/glaze/dialog'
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
import { KeyCaps } from '@celados/glaze/kbd'
import { button } from '@celados/glaze/stylex/button'
import { commandStyleList } from '@celados/glaze/stylex/command'
import { toast } from '@celados/glaze/toast'
import { useShortcut } from '@ui-sdk/solid/shortcuts'
import { createSignal } from 'solid-js'

// FF's command dialog: 540 wide, its top held where a capped panel sits
// centered, so the field stays put as rows filter down; the dialog is the
// surface, so the Command drops its own panel.
const inDialog = commandStyleList()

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

export default function CommandDialog() {
	const [open, setOpen] = createSignal(false)
	// ⌘P (Ctrl+P elsewhere) opens the dialog from anywhere on the page.
	useShortcut('mod+p', () => setOpen((was) => !was))
	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				{...button({ variant: 'secondary', trailingIcon: true })}
			>
				Open
				<KeyCaps keys="mod+p" />
			</button>
			<Dialog open={open()} onOpenChange={setOpen}>
				<DialogBackdrop />
				<DialogContent
					aria-label="Command menu"
					width="lg"
					closeButton={false}
					styles={inDialog.dialog}
					contentStyles={inDialog.dialogBody}
				>
					<Command
						items={grouped(commands)}
						emptyItems={recent}
						styles={inDialog.dialogRoot}
						onAction={(value) => {
							setOpen(false)
							run(value)
						}}
					>
						<CommandInput
							aria-label="Search commands"
							placeholder="Type a command or search…"
						/>
						<CommandEmpty>No results.</CommandEmpty>
						<CommandList />
					</Command>
				</DialogContent>
			</Dialog>
		</>
	)
}
