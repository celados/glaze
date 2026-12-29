import type { JSX } from '@solidjs/web'

import {
	Command,
	CommandEmpty,
	CommandList,
	type CommandData,
} from '@celados/glaze/command'
import {
	createDialogController,
	Dialog,
	DialogBackdrop,
	DialogContent,
	DialogTitle,
	DialogTrigger,
	type DialogController,
} from '@celados/glaze/dialog'
import { IconSearch } from '@celados/glaze/icons'
import { commandStyle, commandStyleList } from '@celados/glaze/stylex/command'
import { kbd, kbdGlyph, kbdGroup } from '@celados/glaze/stylex/kbd'
import { Tabs, TabsList, TabsTab } from '@celados/glaze/tabs'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import { useLocation, useNavigate } from '@solidjs/router'
import * as stylex from '@stylexjs/stylex'
import * as Sdk from '@ui-sdk/solid/command'
import {
	createContext,
	createMemo,
	createSignal,
	For,
	Show,
	useContext,
} from 'solid-js'

import type { Settings } from '../../gateway/src/settings'

import { pages, patternsIndex, sections, sink } from '../content/pages'
import { GITHUB } from '../lib/links'
import { SETTING_ROWS, valueLabel } from '../lib/setting-rows'
import { SettingsContext } from '../lib/settings-context'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	// FF's Search row: a sidebar row, not a boxed field. The glyph, "Search"
	// and the ⌘ K caps in the column the group counts use.
	trigger: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		width: '100%',
		// FF's rail search row: the nav row's height and the body step, both
		// down a step at compact size.
		height: size.navRow,
		paddingLeft: 8,
		paddingRight: 8,
		borderWidth: 0,
		borderRadius: shape.item,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: colors.foreground,
		fontFamily: 'inherit',
		fontSize: size.body,
		lineHeight: size.bodyLine,
		cursor: 'pointer',
		boxSizing: 'border-box',
		outlineOffset: -1,
	},
	glyph: {
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
	},
	label: { flex: 1, textAlign: 'start', color: colors.mutedForeground },
	hidden: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
	// Touch screens have no keys to press.
	keys: {
		display: { default: 'inline-flex', '@media (pointer: coarse)': 'none' },
	},
	field: { borderBottomWidth: 0 },
	// FF's CommandMenuTabs: compact tabs under the field.
	tabs: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: size.commandTabsGap,
		paddingInline: size.commandTabsPx,
		paddingBottom: size.commandTabsPb,
	},
	// FF's CommandMenuList: fills what the cap leaves under the header, with
	// the header's rule on its top edge.
	list: {
		flexGrow: 1,
		minHeight: 0,
		maxHeight: 'none',
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
	},
	// FF's CommandMenuFooter: what the keys do here; the highlighted row's
	// action on the trailing edge.
	footer: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: size.commandFooterGap,
		height: size.commandFooterHeight,
		paddingInline: size.commandFooterPx,
		overflow: 'hidden',
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
	hint: { display: 'flex', flexShrink: 0, alignItems: 'center', gap: 6 },
	action: {
		display: 'flex',
		minWidth: 0,
		alignItems: 'center',
		gap: 6,
		marginLeft: 'auto',
		color: colors.foreground,
	},
	actionLabel: {
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	caps: { display: 'inline-flex', gap: 2 },
	menu: { margin: 0, padding: 0, listStyle: 'none' },
	menuItem: { position: 'relative' },
})

// FF's CommandMenuDialog: the dialog holds its top and caps its height, and
// the menu in it drops its own panel (the dialog is the surface).
const inDialog = commandStyleList()

type Kind = 'page' | 'setting' | 'action'

/** FF's tabs over the list: the rows narrow to one kind. */
const TABS: { value: 'all' | Kind; label: string }[] = [
	{ value: 'all', label: 'All' },
	{ value: 'page', label: 'Pages' },
	{ value: 'setting', label: 'Settings' },
	{ value: 'action', label: 'Actions' },
]

/**
 * The site's pages in reading order, as the page header's arrows walk them
 * (page-heading.tsx): home, then every page. The rail places a few rows on
 * its own (Patterns on top), which does not change the reading order.
 */
const order = [
	{ href: '/', title: 'Home' },
	...pages.map(({ href, title }) => ({ href, title })),
]

/** A row with what it does (the footer's trailing hint) and its tab. */
type SiteCommand = {
	value: string
	label: string
	kind: Kind
	/** What choosing it does, read in the footer: "Open Switch". */
	action: string
	/** More words the search matches: a page's rail group ("Agent kit", "pattern"). */
	keywords?: string[]
	run: () => void
}

/**
 * The site's own command menu (FF's SiteCommandMenu): every page, every
 * setting the right panel offers, and a few actions, in one field, with FF's
 * tabs narrowing the rows. Built on Glaze's Command and Tabs, with FF's
 * CommandMenuDialog frame: the list fills the 440px cap under the field.
 */
function siteCommands(deps: {
	navigate: (href: string) => void
	set: (key: keyof Settings, value: string) => void
	pathname: string
}): { groups: { label: string; items: SiteCommand[] }[] } {
	const page = (
		href: string,
		title: string,
		keywords?: string[],
	): SiteCommand => ({
		value: href,
		label: title,
		kind: 'page',
		action: `Open ${title}`,
		keywords,
		run: () => deps.navigate(href),
	})
	const index = order.findIndex((entry) => entry.href === deps.pathname)
	const previous = index > 0 ? order[index - 1] : undefined
	const next =
		index >= 0 && index < order.length - 1 ? order[index + 1] : undefined
	const actions: SiteCommand[] = [
		...(previous
			? [
					{
						value: 'action:previous',
						label: 'Previous page',
						kind: 'action' as const,
						action: 'Go to the previous page',
						run: () => deps.navigate(previous.href),
					},
				]
			: []),
		...(next
			? [
					{
						value: 'action:next',
						label: 'Next page',
						kind: 'action' as const,
						action: 'Go to the next page',
						run: () => deps.navigate(next.href),
					},
				]
			: []),
		{
			value: 'action:github',
			label: 'Open on GitHub',
			kind: 'action',
			action: 'Open celados/glaze',
			run: () => window.open(GITHUB, '_blank', 'noopener'),
		},
	]
	return {
		groups: [
			{
				label: 'Site',
				items: [
					page('/', 'Home'),
					page(sink.href, sink.title),
					page(patternsIndex.href, patternsIndex.title),
				],
			},
			// A pattern page also answers "pattern" and its kind, so the search
			// finds every pattern, not only those whose title says so.
			...sections.map((section) => ({
				label: section.title,
				items: section.pages.map((entry) =>
					page(
						entry.href,
						entry.title,
						entry.group.startsWith('pattern-')
							? ['pattern', section.title]
							: undefined,
					),
				),
			})),
			{
				label: 'Settings',
				items: SETTING_ROWS.flatMap((row) =>
					row.values.map((value) => ({
						value: `setting:${row.key}:${value}`,
						label: `${row.label}: ${valueLabel(value)}`,
						kind: 'setting' as const,
						action: `Set ${row.label.toLowerCase()} to ${valueLabel(value)}`,
						run: () => deps.set(row.key, value),
					})),
				),
			},
			{ label: 'Actions', items: actions },
		],
	}
}

const SearchContext = createContext<DialogController>()

/**
 * The site's one search dialog (FF's SiteCommandMenuProvider): rendered here,
 * at the shell's root, so no trigger's container hides it (the rail is
 * `display: none` under 1280px). Every `Search` row opens it through the
 * controller and gets focus back when it closes.
 */
export function SearchProvider(props: { children?: JSX.Element }) {
	const controller = createDialogController()
	const navigate = useNavigate()
	const location = useLocation()
	const { set } = useContext(SettingsContext)
	const [tab, setTab] = createSignal<'all' | Kind>('all')
	const all = createMemo(() =>
		siteCommands({
			navigate,
			set: (key, value) => set(key, value as never),
			pathname: location.pathname,
		}),
	)
	const byValue = createMemo(
		() =>
			new Map(
				all().groups.flatMap((group) =>
					group.items.map((item) => [item.value, item] as const),
				),
			),
	)
	const items = createMemo<CommandData>(() =>
		all()
			.groups.map((group) => ({
				type: 'group' as const,
				label: group.label,
				items: group.items
					.filter((item) => tab() === 'all' || item.kind === tab())
					.map((item) => ({
						value: item.value,
						label: item.label,
						keywords: item.keywords,
					})),
			}))
			.filter((group) => group.items.length > 0),
	)
	const look = commandStyle()
	// FF: with tabs under the field, ← and → switch tabs (wrapping) instead of
	// moving the caret; a modified press keeps its editing meaning.
	const stepTab = (event: KeyboardEvent) => {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
		if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) return
		event.preventDefault()
		const current = TABS.findIndex((entry) => entry.value === tab())
		const step = event.key === 'ArrowRight' ? 1 : -1
		setTab(TABS[(current + step + TABS.length) % TABS.length]!.value)
	}
	// The first row is highlighted whenever the dialog opens.
	const [highlighted, setHighlighted] = createSignal<string | null>('/')
	return (
		<SearchContext value={controller}>
			{props.children}
			<Dialog
				controller={controller}
				onOpenChange={(open) => {
					if (!open) return
					setTab('all')
					setHighlighted('/')
				}}
			>
				<DialogBackdrop />
				<DialogContent
					width="lg"
					closeButton={false}
					styles={inDialog.dialog}
					contentStyles={inDialog.dialogBody}
				>
					<DialogTitle {...stylex.attrs(s.hidden)}>Site menu</DialogTitle>
					<Command
						items={items()}
						styles={inDialog.dialogRoot}
						onValueChange={(value) => setHighlighted(value)}
						onAction={(value) => {
							const command = byValue().get(value)
							if (!command) return
							controller.close()
							command.run()
						}}
					>
						{/* FF's CommandMenuInput: the field row carries no rule; the
						    list's top edge closes the header under the tabs. */}
						<div {...look.field(s.field)}>
							<IconSearch aria-hidden="true" {...look.glass()} />
							<Sdk.CommandInput
								aria-label="Site menu"
								placeholder="Go to a page, change a setting…"
								onKeyDown={stepTab}
								{...look.input()}
							/>
						</div>
						{/* A pointer pick must not take focus from the field (FF's
						    CommandMenuTabs); keyboard users still reach the tabs. */}
						<div
							{...stylex.attrs(s.tabs)}
							onMouseDown={(event) => event.preventDefault()}
						>
							<Tabs
								size="compact"
								value={tab()}
								onValueChange={(next) =>
									next !== null && setTab(next as 'all' | Kind)
								}
							>
								<TabsList aria-label="Filter results">
									<For each={TABS}>
										{(entry) => (
											<TabsTab value={entry.value} label={entry.label} />
										)}
									</For>
								</TabsList>
							</Tabs>
						</div>
						<CommandEmpty>Nothing matches.</CommandEmpty>
						<CommandList styles={s.list} />
					</Command>
					<div {...stylex.attrs(s.footer)}>
						<span {...stylex.attrs(s.hint)}>
							Select
							<span {...stylex.attrs(s.caps)}>
								<kbd {...kbdGlyph()}>↑</kbd>
								<kbd {...kbdGlyph()}>↓</kbd>
							</span>
						</span>
						<span {...stylex.attrs(s.hint)}>
							Tabs
							<span {...stylex.attrs(s.caps)}>
								<kbd {...kbdGlyph()}>←</kbd>
								<kbd {...kbdGlyph()}>→</kbd>
							</span>
						</span>
						<span {...stylex.attrs(s.hint)}>
							Close <kbd {...kbd()}>esc</kbd>
						</span>
						<Show when={byValue().get(highlighted() ?? '')}>
							{(command) => (
								<span {...stylex.attrs(s.action)}>
									<span {...stylex.attrs(s.actionLabel)}>
										{command().action}
									</span>
									<kbd {...kbdGlyph()}>↵</kbd>
								</span>
							)}
						</Show>
					</div>
				</DialogContent>
			</Dialog>
		</SearchContext>
	)
}

/**
 * A Search row. The rail's owns ⌘K (`shortcut`); the navigation sheet's is a
 * plain row, so one key binds once.
 */
export function Search(props: { shortcut?: boolean }) {
	const controller = useContext(SearchContext)
	// FF's SidebarMenu > SidebarMenuItem around the row.
	return (
		<ul {...stylex.attrs(s.menu)}>
			<li {...stylex.attrs(s.menuItem)}>
				<DialogTrigger
					controller={controller}
					shortcut={props.shortcut ? 'mod+k' : undefined}
					render={(trigger) => (
						<button {...trigger} {...stylex.attrs(s.trigger)}>
							<IconSearch aria-hidden="true" {...stylex.attrs(s.glyph)} />
							<span {...stylex.attrs(s.label)}>Search</span>
							<kbd aria-hidden="true" {...kbdGroup(s.keys)}>
								<kbd {...kbdGlyph()}>⌘</kbd>
								<kbd {...kbd()}>K</kbd>
							</kbd>
						</button>
					)}
				/>
			</li>
		</ul>
	)
}
