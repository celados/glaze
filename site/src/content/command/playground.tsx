import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Command,
	CommandEmpty,
	CommandFilters,
	CommandFooter,
	CommandInput,
	CommandList,
	CommandTabs,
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
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { button } from '@celados/glaze/stylex/button'
import { commandStyleList } from '@celados/glaze/stylex/command'
import { toast } from '@celados/glaze/toast'
import * as stylex from '@stylexjs/stylex'
import { useShortcut } from '@ui-sdk/solid/shortcuts'
import { createSignal, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's command menu playground (lib/docs/playgrounds/command-menu.tsx): one
// menu, two homes: inline in the preview, and in the dialog the trigger
// shortcut opens. The controls drive both. Glaze ships no command dialog
// part, so the dialog is a Dialog around the Command; its shortcut fires
// only while the preview has focus, so the site's
// own ⌘K keeps the key everywhere else. With Tabs and Filters both on, the
// filters are a row of their own under the tabs (CommandTabs takes no
// children).

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: '100%',
		paddingTop: 8,
	},
	// The panel is sized by its rows up to a cap; the list scrolls past it.
	panel: { width: '100%', maxWidth: 560, maxHeight: 400 },
	list: { flexGrow: 1, minHeight: 0, maxHeight: 'none' },
})

// FF's command dialog (stylex/command's dialog parts): 540 wide, capped at
// 440, its top held where a capped panel sits centered; the dialog is the
// surface, so the Command drops its own panel.
const inDialog = commandStyleList()

/** A command: its row, plus the group it lists under. */
type Row = CommandDataItem & {
	icon: IconComponent
	description?: string
	/** Names Enter in the footer while highlighted; defaults to the label. */
	action?: string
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
		action: 'Go to Home',
		icon: IconHome,
		group: 'Go to',
	},
	{
		value: 'inbox',
		label: 'Inbox',
		action: 'Go to Inbox',
		description: '3 unread',
		icon: IconInbox,
		group: 'Go to',
		keywords: ['mail', 'notifications'],
	},
	{
		value: 'calendar',
		label: 'Calendar',
		action: 'Go to Calendar',
		description: 'Today',
		icon: IconCalendar,
		group: 'Go to',
		keywords: ['events', 'schedule'],
	},
	{
		value: 'starred',
		label: 'Starred',
		action: 'Go to Starred',
		icon: IconStar,
		group: 'Go to',
		keywords: ['favorites'],
	},
	{
		value: 'recent',
		label: 'Recent',
		action: 'Go to Recent',
		description: 'Last 7 days',
		icon: IconClock,
		group: 'Go to',
		keywords: ['history'],
	},
	{
		value: 'settings',
		label: 'Settings',
		action: 'Go to Settings',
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

// Listed first, under "Recent", while nothing is typed.
const suggestions = ['calendar', 'new-file', 'settings']

const tabs = [
	{ value: 'all', label: 'All' },
	{ value: 'Actions', label: 'Actions' },
	{ value: 'Go to', label: 'Go to' },
	{ value: 'Help', label: 'Help' },
]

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

const triggers = ['mod+k', 'mod+j', 'mod+p', 'mod+/']

function CommandPlayground(props: { values: PlaygroundValues }) {
	const [open, setOpen] = createSignal(false)
	const [tab, setTab] = createSignal('all')
	const [type, setType] = createSignal<string | null>('all')
	const [sort, setSort] = createSignal<string | null>('default')

	// The header controls are state; the rows derive from them.
	const visible = () => {
		let rows = commands.map(({ description, shortcut, ...row }) => ({
			...row,
			...(props.values.descriptions && description ? { description } : {}),
			...(props.values.shortcuts && shortcut ? { shortcut } : {}),
		}))
		if (props.values.tabs && tab() !== 'all')
			rows = rows.filter((row) => row.group === tab())
		if (props.values.filters && type() !== 'all')
			rows = rows.filter((row) => row.group === type())
		if (props.values.filters && sort() === 'az')
			rows = [...rows].sort((a, b) => a.label!.localeCompare(b.label!))
		return rows
	}
	const recent = (): CommandData | undefined => {
		if (!props.values.suggestions) return undefined
		const rows = visible()
		const first = rows.filter((row) => suggestions.includes(row.value))
		if (!first.length) return undefined
		return [
			{ type: 'group', label: 'Recent', items: first },
			...grouped(rows.filter((row) => !suggestions.includes(row.value))),
		]
	}
	const run = (value: string) => {
		setOpen(false)
		toast(`Ran “${commands.find((row) => row.value === value)?.label}”`)
	}

	// The trigger is bound only while focus is inside the preview: the site's
	// own ⌘K menu keeps the key everywhere else on the page. Bound on focus, it
	// is the most recently registered, so it answers ahead of the site's.
	const [inside, setInside] = createSignal(false)
	useShortcut(
		() => (inside() ? String(props.values.shortcut) : null),
		() => setOpen((was) => !was),
		{ description: 'Open the command menu' },
	)

	const menu = (inline: boolean) => (
		<Command
			items={grouped(visible())}
			emptyItems={recent()}
			onAction={run}
			styles={inline ? s.panel : inDialog.dialogRoot}
		>
			<CommandInput
				aria-label="Search commands"
				placeholder="Type a command or search…"
			/>
			<Show when={props.values.tabs}>
				<CommandTabs tabs={tabs} value={tab()} onValueChange={setTab} />
			</Show>
			<Show when={props.values.filters}>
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
			</Show>
			<CommandEmpty>No results.</CommandEmpty>
			<CommandList styles={inline && s.list} />
			<Show when={props.values.footer}>
				<CommandFooter />
			</Show>
		</Command>
	)

	return (
		<div
			onFocusIn={() => setInside(true)}
			onFocusOut={(event) => {
				const next = event.relatedTarget as Node | null
				if (!next || !event.currentTarget.contains(next)) setInside(false)
			}}
			{...stylex.props(s.demo)}
		>
			{menu(true)}
			<button
				type="button"
				onClick={() => setOpen(true)}
				{...button({ variant: 'secondary', trailingIcon: true })}
			>
				Open as a dialog
				<KeyCaps keys={String(props.values.shortcut)} />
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
					{menu(false)}
				</DialogContent>
			</Dialog>
		</div>
	)
}

function code(values: PlaygroundValues) {
	const row = (fields: string[]) => `\t{ ${fields.join(', ')} },`
	const sample = [
		row([
			"value: 'new-file'",
			"label: 'New file'",
			...(values.descriptions ? ["description: 'Blank document'"] : []),
			'icon: IconPlus',
			...(values.shortcuts ? ["shortcut: 'mod+n'"] : []),
			"group: 'Actions'",
		]),
		row([
			"value: 'theme'",
			"label: 'Toggle dark mode'",
			...(values.descriptions ? ["description: 'System, light, or dark'"] : []),
			'icon: IconMoon',
			...(values.shortcuts ? ["shortcut: 'mod+shift+l'"] : []),
			"group: 'Actions'",
		]),
		row([
			"value: 'calendar'",
			"label: 'Calendar'",
			"action: 'Go to Calendar'",
			...(values.descriptions ? ["description: 'Today'"] : []),
			'icon: IconCalendar',
			"group: 'Go to'",
		]),
		row([
			"value: 'settings'",
			"label: 'Settings'",
			"action: 'Go to Settings'",
			...(values.descriptions ? ["description: 'Account and workspace'"] : []),
			'icon: IconSettings',
			...(values.shortcuts ? ["shortcut: 'mod+,'"] : []),
			"group: 'Go to'",
		]),
	]
	const parts = [
		'Command',
		'CommandEmpty',
		...(values.filters ? ['CommandFilters'] : []),
		...(values.footer ? ['CommandFooter'] : []),
		'CommandInput',
		'CommandList',
		...(values.tabs ? ['CommandTabs'] : []),
		'type CommandData',
	]
	const scoped = values.tabs || values.filters
	const state = [
		'const [open, setOpen] = createSignal(false)',
		'const run = (value: string) => {',
		'\tsetOpen(false)',
		'\t/* … run the command */',
		'}',
		...(values.tabs ? ["const [tab, setTab] = createSignal('all')"] : []),
		...(values.filters
			? [
					"const [type, setType] = createSignal<string | null>('all')",
					"const [sort, setSort] = createSignal<string | null>('default')",
				]
			: []),
	]
	const derived = scoped
		? [
				'',
				'// The header controls are your state: derive the rows from them.',
				'const visible = () => {',
				'\tlet rows = commands',
				...(values.tabs
					? [
							"\tif (tab() !== 'all') rows = rows.filter((row) => row.group === tab())",
						]
					: []),
				...(values.filters
					? [
							"\tif (type() !== 'all') rows = rows.filter((row) => row.group === type())",
							"\tif (sort() === 'az') rows = [...rows].sort((a, b) => a.label.localeCompare(b.label))",
						]
					: []),
				'\treturn rows',
				'}',
			]
		: []
	const header = [
		...(values.tabs
			? [
					'\t\t\t<CommandTabs tabs={tabs} value={tab()} onValueChange={setTab} />',
				]
			: []),
		...(values.filters
			? [
					'\t\t\t<CommandFilters>',
					'\t\t\t\t<Select items={types} value={type()} onValueChange={setType}>',
					'\t\t\t\t\t<SelectTrigger variant="borderless" aria-label="Type" />',
					'\t\t\t\t\t<SelectContent />',
					'\t\t\t\t</Select>',
					'\t\t\t\t<Select items={sorts} value={sort()} onValueChange={setSort}>',
					'\t\t\t\t\t<SelectTrigger variant="borderless" aria-label="Sort" />',
					'\t\t\t\t\t<SelectContent />',
					'\t\t\t\t</Select>',
					'\t\t\t</CommandFilters>',
				]
			: []),
	]
	const items = `grouped(${scoped ? 'visible()' : 'commands'})`
	const list = (name: string, entries: { value: string; label: string }[]) =>
		`const ${name} = [\n${entries.map((e) => `\t{ value: '${e.value}', label: '${e.label}' },`).join('\n')}\n]`
	const lists = [
		...(values.tabs ? [list('tabs', tabs)] : []),
		...(values.filters ? [list('types', types), list('sorts', sorts)] : []),
	]
		.map((entry) => `\n${entry}\n`)
		.join('')
	return `import {
${parts.map((part) => `\t${part},`).join('\n')}
} from '@celados/glaze/command'
import { Dialog, DialogBackdrop, DialogContent } from '@celados/glaze/dialog'
import { IconCalendar, IconMoon, IconPlus, IconSettings } from '@celados/glaze/icons'
import { KeyCaps } from '@celados/glaze/kbd'${
		values.filters
			? "\nimport { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'"
			: ''
	}
import { button } from '@celados/glaze/stylex/button'
import { commandStyleList } from '@celados/glaze/stylex/command'
import { useShortcut } from '@ui-sdk/solid/shortcuts'
import { createSignal } from 'solid-js'

// 540 wide (width="lg"), its top held where a capped panel sits centered, so
// the field stays put as rows filter down; the Command drops its own panel.
const inDialog = commandStyleList()

const commands = [
${sample.join('\n')}
	/* … */
]

/** Rows as groups, in the order the groups first appear. */
const grouped = (rows: typeof commands): CommandData =>
	[...new Set(rows.map((row) => row.group))].map((label) => ({
		type: 'group' as const,
		label,
		items: rows.filter((row) => row.group === label),
	}))
${lists}${
		values.suggestions
			? `
// Listed first, under "Recent", while nothing is typed.
const recent: CommandData = [
	{ type: 'group', label: 'Recent', items: [calendar, newFile, settings] },
	/* …the other groups */
]
`
			: ''
	}
${state.join('\n')}${derived.length ? `\n${derived.join('\n')}` : ''}

// The combo that toggles the dialog from anywhere. mod is ⌘ on a Mac, Ctrl elsewhere.
useShortcut('${values.shortcut}', () => setOpen((was) => !was))

<button type="button" onClick={() => setOpen(true)} {...button({ variant: 'secondary', trailingIcon: true })}>
	Open as a dialog
	<KeyCaps keys="${values.shortcut}" />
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
		<Command items={${items}}${values.suggestions ? ' emptyItems={recent}' : ''} onAction={run} styles={inDialog.dialogRoot}>
			<CommandInput aria-label="Search commands" placeholder="Type a command or search…" />
${header.length ? `${header.join('\n')}\n` : ''}			<CommandEmpty>No results.</CommandEmpty>
			<CommandList />${values.footer ? '\n\t\t\t{/* Hints follow the menu: tabs add ← →, a dialog adds Esc. */}\n\t\t\t<CommandFooter />' : ''}
		</Command>
	</DialogContent>
</Dialog>

{/* Inline instead: drop the dialog and give the Command a height. */}`
}

export default {
	Component: CommandPlayground,
	controls: [
		{
			key: 'shortcut',
			label: 'Trigger shortcut',
			section: 'Dialog',
			// ⌘K on Apple platforms, Ctrl+K elsewhere, as the caps draw it.
			options: triggers.map((keys) => ({ value: keys, keys })),
		},
		{
			key: 'descriptions',
			label: 'Descriptions',
			section: 'Rows',
			toggle: true,
		},
		{ key: 'shortcuts', label: 'Shortcut caps', toggle: true },
		{ key: 'suggestions', label: 'Suggestions first', toggle: true },
		{ key: 'tabs', label: 'Tabs', section: 'Under the field', toggle: true },
		{ key: 'filters', label: 'Filters', toggle: true },
		{
			key: 'footer',
			label: 'Footer hints',
			section: 'Under the list',
			toggle: true,
		},
	],
	initial: {
		shortcut: 'mod+k',
		descriptions: true,
		shortcuts: true,
		suggestions: true,
		tabs: true,
		filters: false,
		footer: true,
	},
	code,
	stage: { minHeight: 480, align: 'top' },
} satisfies Playground
