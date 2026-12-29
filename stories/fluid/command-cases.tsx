import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { IconComponent } from '../../src/primitives/icon'

import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandGroupLabel,
	CommandInput,
	CommandItem,
	CommandFilters,
	CommandFooter,
	CommandList,
	CommandSeparator,
	CommandTabs,
	createCommandController,
	type CommandData,
	type CommandDataItem,
} from '../../src/components/command'
import {
	Dialog,
	DialogBackdrop,
	DialogContent,
} from '../../src/components/dialog'
import {
	IconCalendar,
	IconCreditCard,
	IconInbox,
	IconLink,
	IconMoon,
	IconPlus,
	IconSettings,
	IconTrash,
	IconUser,
} from '../../src/components/icons'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { button } from '../../src/stylex/button'
import { commandStyleList } from '../../src/stylex/command'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK Command (docs/ui-sdk-migration/components/
// command.md); the e2e is tests/storybook/command.spec.ts and
// tests/conformance/command.contract.ts.

const styles = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	stage: { display: 'flex', gap: 8, flexWrap: 'wrap' },
})

const secondary = () => button({ variant: 'secondary' })

// The palette is the dialog's whole body: the dialog is the surface.
const inDialog = commandStyleList()

export const commands: CommandData = [
	{
		type: 'group',
		label: 'Suggestions',
		items: [
			{ value: 'calendar', label: 'Calendar' },
			{ value: 'emoji', label: 'Search emoji' },
			{ value: 'calculator', label: 'Calculator', disabled: true },
		],
	},
	{ type: 'separator' },
	{
		type: 'group',
		label: 'Settings',
		items: [
			{ value: 'profile', label: 'Profile', shortcut: 'mod+shift+p' },
			{ value: 'billing', label: 'Billing', shortcut: 'mod+shift+b' },
			{
				value: 'theme',
				label: 'Change theme…',
				items: [
					{ value: 'light', label: 'Light' },
					{ value: 'dark', label: 'Dark' },
				],
			},
		],
	},
]

/** Commands as data, with groups, a disabled row, shortcuts and a page. */
export function CommandBasic() {
	const [ran, setRan] = createSignal('')
	return (
		<DemoColumn width={420}>
			<div {...stylex.props(styles.column)}>
				<Command items={commands} onAction={(value) => setRan(value)}>
					<CommandInput
						aria-label="Search commands"
						placeholder="Type a command or search…"
					/>
					<CommandEmpty>No results found.</CommandEmpty>
					<CommandList />
				</Command>
				<Readout name="ran" label="Ran">
					{ran()}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** Composed rows with icons; a pending action dims its row. */
export function CommandComposed() {
	const [ran, setRan] = createSignal('')
	const rows = [
		{ value: 'calendar', label: 'Calendar', icon: IconCalendar },
		{ value: 'profile', label: 'Profile', icon: IconUser },
		{ value: 'billing', label: 'Billing', icon: IconCreditCard },
		{ value: 'settings', label: 'Settings', icon: IconSettings },
	]
	return (
		<DemoColumn width={420}>
			<div {...stylex.props(styles.column)}>
				<Command
					onAction={(value) =>
						new Promise<void>((resolve) =>
							setTimeout(() => {
								setRan(value)
								resolve()
							}, 300),
						)
					}
				>
					<CommandInput aria-label="Search actions" placeholder="Search…" />
					<CommandEmpty>No actions found.</CommandEmpty>
					<CommandList>
						<CommandGroup>
							<CommandGroupLabel>Actions</CommandGroupLabel>
							<For each={rows}>
								{(row) => (
									<CommandItem
										value={row.value}
										label={row.label}
										icon={row.icon}
									/>
								)}
							</For>
						</CommandGroup>
						<CommandSeparator />
						<CommandItem value="sign-out" label="Sign out" />
					</CommandList>
				</Command>
				<Readout name="ran" label="Ran">
					{ran()}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** A destructive command reads in the danger colour, dimmer until lit. */
export function CommandDestructive() {
	return (
		<DemoColumn width={420}>
			<Command>
				<CommandInput aria-label="Search actions" />
				<CommandEmpty>No actions found.</CommandEmpty>
				<CommandList>
					<CommandItem value="rename" label="Rename" icon={IconUser} />
					<CommandItem
						value="delete"
						label="Delete project"
						icon={IconTrash}
						destructive
					/>
				</CommandList>
			</Command>
		</DemoColumn>
	)
}

/** A long list scrolls under the field. */
export function CommandLong() {
	const items = Array.from({ length: 30 }, (_, i) => ({
		value: `file-${i + 1}`,
		label: `Open file ${i + 1}`,
	}))
	return (
		<DemoColumn width={420}>
			<Command items={items}>
				<CommandInput aria-label="Search files" />
				<CommandEmpty>No files.</CommandEmpty>
				<CommandList />
			</Command>
		</DemoColumn>
	)
}

/**
 * A long list in named groups, like a site menu: a search narrows it to rows
 * that sat deep in the full list.
 */
export function CommandLongGroups() {
	const group = (label: string, names: string[]) => ({
		type: 'group' as const,
		label,
		items: names.map((name) => ({ value: name.toLowerCase(), label: name })),
	})
	const items: CommandData = [
		group('Pages', ['Home', 'Introduction', 'Changelog']),
		group('Foundations', ['Theming', 'Motion', 'Surfaces', 'Typography']),
		group('Components', [
			'Accordion',
			'Autocomplete',
			'Avatar',
			'Badge',
			'Button',
			'Calendar',
			'Card',
			'Checkbox',
			'Collapsible',
			'Combobox',
			'Command',
			'Dialog',
			'Menu',
			'Popover',
			'Select',
			'Switch',
			'Tabs',
		]),
		group('Charts', [
			'Charts',
			'Bar chart',
			'Line chart',
			'Area chart',
			'Pie chart',
			'Radar chart',
			'Ring chart',
			'Scatter chart',
			'Heatmap chart',
		]),
	]
	return (
		<DemoColumn width={420}>
			<Command items={items}>
				<CommandInput aria-label="Search pages" />
				<CommandEmpty>Nothing matches.</CommandEmpty>
				<CommandList />
			</Command>
		</DemoColumn>
	)
}

/**
 * A palette in a dialog, open: the footer adds Close Esc by itself, and its
 * hairline shows while the long list can still scroll down.
 */
export function CommandInDialog() {
	const [open, setOpen] = createSignal(true)
	const items = Array.from({ length: 30 }, (_, i) => ({
		value: `file-${i + 1}`,
		label: `Open file ${i + 1}`,
	}))
	return (
		<>
			<button type="button" onClick={() => setOpen(true)} {...secondary()}>
				Open palette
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
					<Command items={items} autoHighlight styles={inDialog.dialogRoot}>
						<CommandInput aria-label="Search files" />
						<CommandEmpty>No files.</CommandEmpty>
						<CommandList />
						<CommandFooter />
					</Command>
				</DialogContent>
			</Dialog>
		</>
	)
}

/** `query` and `value` controlled; the controller types and runs. */
export function CommandControlled() {
	const command = createCommandController()
	const [query, setQuery] = createSignal('')
	const [value, setValue] = createSignal<string | null>(null)
	const [ran, setRan] = createSignal('')
	return (
		<DemoColumn width={420}>
			<div {...stylex.props(styles.column)}>
				<Command
					items={commands}
					controller={command}
					query={query()}
					onQueryChange={(next) => setQuery(next)}
					value={value()}
					onValueChange={(next) => setValue(next)}
					onAction={(next) => setRan(next)}
				>
					<CommandInput aria-label="Search commands" />
					<CommandEmpty>No results found.</CommandEmpty>
					<CommandList />
				</Command>
				<div {...stylex.props(styles.stage)}>
					<button
						type="button"
						onClick={() => setQuery('bil')}
						{...secondary()}
					>
						Type “bil”
					</button>
					<button type="button" onClick={() => command.run()} {...secondary()}>
						Run highlighted
					</button>
				</div>
				<Readout name="state">
					{`${query()}|${value() ?? 'null'}|${ran()}`}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** A palette row: Glaze's row fields on a data command, and its group. */
type PaletteRow = CommandDataItem & {
	description?: string
	icon?: IconComponent
	action?: string
	group: string
}

const palette: PaletteRow[] = [
	{
		value: 'new-file',
		label: 'New file',
		description: 'Blank document',
		icon: IconPlus,
		shortcut: 'mod+n',
		group: 'Actions',
	},
	{
		value: 'theme',
		label: 'Toggle dark mode',
		description: 'System, light, or dark',
		icon: IconMoon,
		group: 'Actions',
	},
	{
		value: 'copy-link',
		label: 'Copy link',
		description: 'To this page',
		icon: IconLink,
		group: 'Actions',
	},
	{
		value: 'inbox',
		label: 'Inbox',
		description: '3 unread',
		icon: IconInbox,
		action: 'Go to Inbox',
		group: 'Go to',
	},
	{
		value: 'calendar',
		label: 'Calendar',
		description: 'Today',
		icon: IconCalendar,
		action: 'Go to Calendar',
		group: 'Go to',
	},
	{
		value: 'settings',
		label: 'Settings',
		description: 'Account and workspace',
		icon: IconSettings,
		action: 'Go to Settings',
		group: 'Go to',
	},
]

const byGroup = (rows: PaletteRow[]): CommandData =>
	[...new Set(rows.map((row) => row.group))].map((label) => ({
		type: 'group' as const,
		label,
		items: rows.filter((row) => row.group === label),
	}))

const tabs = [
	{ value: 'all', label: 'All' },
	{ value: 'Actions', label: 'Actions' },
	{ value: 'Go to', label: 'Go to' },
]

/**
 * FF's palette header and footer: rows with descriptions, tabs under the field
 * (← → in the field), and the hint strip naming what Enter does.
 */
export function CommandTabsAndFooter() {
	const [tab, setTab] = createSignal('all')
	const [ran, setRan] = createSignal('')
	const rows = () =>
		tab() === 'all' ? palette : palette.filter((row) => row.group === tab())
	return (
		<DemoColumn width={520}>
			<div {...stylex.props(styles.column)}>
				<Command
					items={byGroup(rows())}
					autoHighlight
					onAction={(value) => setRan(value)}
				>
					<CommandInput
						aria-label="Search commands"
						placeholder="Type a command or search…"
					/>
					<CommandTabs tabs={tabs} value={tab()} onValueChange={setTab} />
					<CommandEmpty>No results.</CommandEmpty>
					<CommandList />
					<CommandFooter />
				</Command>
				<Readout name="tab">{tab()}</Readout>
				<Readout name="ran" label="Ran">
					{ran()}
				</Readout>
			</div>
		</DemoColumn>
	)
}

const types = [
	{ value: 'all', label: 'All types' },
	{ value: 'Actions', label: 'Actions' },
	{ value: 'Go to', label: 'Go to' },
]

/** A frameless bar of compact filter controls under the field. */
export function CommandFilterBar() {
	const [type, setType] = createSignal<string | null>('all')
	const rows = () =>
		type() === 'all' ? palette : palette.filter((row) => row.group === type())
	return (
		<DemoColumn width={520}>
			<Command items={byGroup(rows())}>
				<CommandInput
					aria-label="Search commands"
					placeholder="Type a command or search…"
				/>
				<CommandFilters>
					<Select items={types} value={type()} onValueChange={setType}>
						<SelectTrigger variant="borderless" aria-label="Type" />
						<SelectContent />
					</Select>
				</CommandFilters>
				<CommandEmpty>No results.</CommandEmpty>
				<CommandList />
			</Command>
		</DemoColumn>
	)
}
