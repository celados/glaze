import { dynamic, type JSX } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/command'
import {
	createContext,
	createEffect,
	createSignal,
	For,
	omit,
	Show,
	useContext,
	type ComponentProps,
	type Setter,
} from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { CommandStyleOptions } from '../stylex/command'
import type { StyleArg } from '../stylex/compose'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { useInDialog } from '../primitives/dialog-scope'
import { commandStyle, commandStyleList } from '../stylex/command'
import { mergeStyle, withStyleX } from '../stylex/compose'
import { IconChevronRight, IconSearch } from './icons'
import { KeyCaps } from './kbd'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'
import { Tabs, TabsList, TabsTab } from './tabs'

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

// The Fluid command menu on UI SDK's Command (docs/ui-sdk-migration/components/
// command.md): a search field over a list of actions that stays open. UI SDK
// owns the field's `combobox` role over an always-expanded listbox, fuzzy
// filtering and ranking, match marks, the highlight (focus stays in the field,
// `aria-activedescendant` names the row), Enter and click to run, shortcuts,
// pages with Backspace and Escape to go back, pending actions and async
// status. Glaze adds the look: the raised panel, the field row with its glass
// and hairline, the Select's rows with keycaps and a chevron on a command that
// opens a page, and the empty line, and FF's header and footer rows: tabs
// under the field (← and → in the field switch them), a bar of compact filter
// controls, and the hint strip naming what Enter does to the highlighted row.
// The list scrolls in Glaze's ScrollArea, never the platform bar. Built from
// public layers only: `primitives/command`, `stylex/command` and the
// ScrollArea component. A palette in a dialog is a composition (a pattern), not
// part of this component.

export {
	createCommandController,
	type CommandActionDetails,
	type CommandController,
	type CommandData,
	type CommandDataItem,
	type CommandItemState,
	type CommandPagesChangeReason,
	type CommandQueryChangeReason,
	type CommandValueChangeDetails,
	type CommandValueChangeReason,
} from '@ui-sdk/solid/command'

type SizeName = NonNullable<CommandStyleOptions['size']>

/** A tab of `CommandTabs`. */
export type CommandTab = {
	value: string
	label: string
	icon?: IconComponent
}

type MountedTabs = {
	tabs: readonly CommandTab[]
	value: string
	onValueChange: (value: string) => void
}

/** The highlighted row's word for Enter, and which row said it. */
type Lit = { row: symbol; action: string }

type CommandShared = {
	size: () => SizeName | undefined
	/** The tabs under the field, while a `CommandTabs` is mounted. */
	tabs: () => MountedTabs | undefined
	setTabs: (tabs: MountedTabs | undefined) => void
	/** What Enter does to the highlighted row, as that row reports it. */
	lit: () => Lit | undefined
	setLit: Setter<Lit | undefined>
}

const CommandContext = createContext<CommandShared>()

type CommandOwn = {
	/** Pins the panel to one density step; omitted, it follows the size theme. */
	size?: SizeName
	/**
	 * StyleX overrides for the panel, composed after Glaze's. In a dialog,
	 * `commandStyleList().dialogRoot` (`@celados/glaze/stylex/command`) drops
	 * the panel: the dialog is the surface (its `dialog` and `dialogBody` go on
	 * the `DialogContent`).
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Command` props verbatim (docs: `@ui-sdk/solid`
 * `components/command.md`): `value` / `defaultValue` / `onValueChange` (the
 * highlighted command), `query` / `defaultQuery` / `onQueryChange`, `pages` /
 * `defaultPages` / `onPagesChange`, `onAction(value, details)` (a Promise marks
 * the command pending), `items` and `emptyItems` (Glaze's rows when the list
 * has no children), `filter`, `autoHighlight`, `loop`, `status`, `onLoadMore`,
 * `controller` (`createCommandController()`), `render`, and the panel's native
 * attributes. `children` are the panel's parts: a `CommandInput`, a
 * `CommandEmpty` and a `CommandList`.
 */
export type CommandProps = Omit<
	ComponentProps<typeof Sdk.Command>,
	keyof CommandOwn
> &
	CommandOwn

/**
 * Data commands with a `description` get it as one more keyword: UI SDK ranks
 * data commands by their label and keywords, and FF's search matches the
 * description too.
 */
function searchable(
	items: Sdk.CommandData | undefined,
): Sdk.CommandData | undefined {
	if (!items) return items
	return items.map((entry) => {
		if (typeof entry === 'string') return entry
		if ('type' in entry)
			return entry.type === 'group'
				? { ...entry, items: searchable(entry.items)! }
				: entry
		const description = (entry as DataCommand).description
		const page = entry.items ? { items: searchable(entry.items)! } : {}
		return description
			? {
					...entry,
					...page,
					keywords: [...(entry.keywords ?? []), description],
				}
			: { ...entry, ...page }
	}) as Sdk.CommandData
}

/** Fluid Functionalism command menu: the raised panel around its parts. */
export function Command(props: CommandProps) {
	const rest = omit(
		props,
		'size',
		'styles',
		'class',
		'style',
		'items',
		'emptyItems',
	)
	const look = () => commandStyle({ size: props.size })
	const [tabs, setTabs] = createSignal<MountedTabs | undefined>()
	const [lit, setLit] = createSignal<Lit | undefined>()
	const shared: CommandShared = {
		size: () => props.size,
		tabs,
		setTabs,
		lit,
		setLit,
	}
	return (
		<CommandContext value={shared}>
			<Sdk.Command
				{...rest}
				items={searchable(props.items)}
				emptyItems={searchable(props.emptyItems)}
				{...withStyleX(() => look().root(props.styles), props)}
			/>
		</CommandContext>
	)
}

type CommandInputOwn = {
	/** The glyph before the field. Default: a search glass. */
	icon?: IconComponent
	/** StyleX overrides for the input, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CommandInput` props verbatim (`placeholder`, `render`, and every
 * `<input>` attribute and handler; name it with `aria-label`), plus Glaze's
 * data props. The input sits in Glaze's field row with its glyph.
 */
export type CommandInputProps = Omit<
	ComponentProps<typeof Sdk.CommandInput>,
	keyof CommandInputOwn
> &
	CommandInputOwn

/** The search field: a glass, the input, and a hairline under the row. */
export function CommandInput(props: CommandInputProps) {
	const rest = omit(props, 'icon', 'styles', 'class', 'style')
	const command = useContext(CommandContext)
	const look = () => commandStyle({ size: command?.size() })
	const Icon = dynamic(() => props.icon ?? IconSearch)
	return (
		<div
			{...look().field()}
			// With tabs under the field, ← and → switch them (wrapping) instead of
			// moving the caret; modified presses keep their editing meaning. The
			// input's own handlers run first and may prevent it.
			onKeyDown={(event) => {
				const mounted = command?.tabs()
				if (
					!mounted ||
					mounted.tabs.length === 0 ||
					(event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
					event.defaultPrevented ||
					event.isComposing ||
					event.shiftKey ||
					event.altKey ||
					event.metaKey ||
					event.ctrlKey
				)
					return
				event.preventDefault()
				const count = mounted.tabs.length
				const current = mounted.tabs.findIndex(
					(tab) => tab.value === mounted.value,
				)
				// The step follows the reading direction: → is the next tab in
				// left-to-right text.
				const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
				const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1
				const next = (Math.max(current, 0) + step + count) % count
				mounted.onValueChange(mounted.tabs[next]!.value)
			}}
			// A press on the glass or the row's padding focuses the input, without
			// moving focus away first.
			onPointerDown={(event) => {
				const input = event.currentTarget.querySelector('input')
				if (!input || event.target === input) return
				event.preventDefault()
				input.focus()
			}}
		>
			<Icon {...decorative} {...look().glass()} />
			<Sdk.CommandInput
				{...rest}
				{...withStyleX(() => look().input(props.styles), props)}
			/>
		</div>
	)
}

type CommandEmptyOwn = {
	/** StyleX overrides, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CommandEmpty` props verbatim; its children are the message shown
 * while no command matches.
 */
export type CommandEmptyProps = Omit<
	ComponentProps<typeof Sdk.CommandEmpty>,
	keyof CommandEmptyOwn
> &
	CommandEmptyOwn

/** The muted, centred line shown while no command matches. */
export function CommandEmpty(props: CommandEmptyProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.CommandEmpty
			{...rest}
			{...withStyleX(() => commandStyle().empty(props.styles), props)}
		/>
	)
}

type CommandListOwn = {
	/**
	 * StyleX overrides for the list, composed after Glaze's: the box the rows
	 * scroll in (`maxHeight`, 300px by default; `flexGrow`).
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `CommandList` props verbatim (`render`, native attributes).
 * `children` are the rows (a function of the list's state, or composed
 * `CommandItem`s and groups); omitted, the command's visible `items` (ranked,
 * on the current page) render as Glaze rows.
 */
export type CommandListProps = Omit<
	ComponentProps<typeof Sdk.CommandList>,
	keyof CommandListOwn
> &
	CommandListOwn

/**
 * The rows, at most 300px tall, scrolling under the field in a ScrollArea; the
 * highlighted row sits on the list's one sliding highlight.
 */
export function CommandList(props: CommandListProps) {
	const rest = omit(props, 'styles', 'class', 'style', 'children')
	const look = commandStyle()
	const scroll = commandStyleList()
	const rows = (state: Sdk.CommandListState) => {
		const children = props.children
		if (typeof children === 'function') return children(state)
		if (children !== undefined) return children
		return <CommandDataRows items={state.items} />
	}
	return (
		<Sdk.CommandList
			{...rest}
			{...withStyleX(() => look.list(props.styles), props)}
		>
			{(state: Sdk.CommandListState) => (
				<ScrollArea styles={scroll.scrollArea}>
					{/* The list owns keyboard focus and scrolls its highlighted row into
					    view: its viewport is no tab stop of its own. */}
					<ScrollAreaViewport styles={scroll.scrollViewport} tabindex={-1}>
						<ScrollAreaContent
							styles={scroll.scrollContent}
							ref={motion((element) =>
								attachFluidHover(element, {
									rows: '[role="option"]',
									follow: 'data-highlighted',
									highlight: look.highlight(),
								}),
							)}
						>
							{rows(state)}
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			)}
		</Sdk.CommandList>
	)
}

/**
 * A data command that also carries Glaze's row fields (`destructive`,
 * `description`, `icon`, `action`, as on `CommandItem`): UI SDK's data type has
 * no such fields, so declare the list as `CommandDataItem & { description?:
 * string }` entries (a variable, not an inline literal) to have the rows drawn
 * with them.
 */
type DataCommand = Sdk.CommandDataItem & {
	destructive?: boolean
	description?: string
	icon?: IconComponent
	action?: string
}

/** Visible data commands as Glaze rows, groups and separators. */
function CommandDataRows(props: { items: Sdk.CommandData }) {
	return (
		<For each={props.items}>
			{(entry) => {
				if (typeof entry !== 'string' && 'type' in entry) {
					if (entry.type === 'separator') return <CommandSeparator />
					return (
						<CommandGroup>
							<Show when={entry.label}>
								<CommandGroupLabel>{entry.label}</CommandGroupLabel>
							</Show>
							<CommandDataRows items={entry.items} />
						</CommandGroup>
					)
				}
				const command: DataCommand =
					typeof entry === 'string' ? { value: entry, label: entry } : entry
				return (
					<CommandItem
						value={command.value}
						label={command.label}
						description={command.description}
						icon={command.icon}
						action={command.action}
						keywords={command.keywords}
						disabled={command.disabled}
						shortcut={command.shortcut}
						destructive={command.destructive}
						opensPage={command.items !== undefined}
					/>
				)
			}}
		</For>
	)
}

type CommandItemOwn = {
	/** A glyph before the label. */
	icon?: IconComponent
	/**
	 * A muted line after the label, at its size (`Blank document`). The search
	 * matches it as well as the label and keywords.
	 */
	description?: string
	/**
	 * What a `CommandFooter` names Enter while this row is highlighted (`Go to
	 * Inbox`). Default: the label.
	 */
	action?: string
	/**
	 * Ends the row with a chevron: choosing it opens a page of more commands. Set
	 * on its own for a data command with `items`; a composed command with `page`
	 * shows it already.
	 */
	opensPage?: boolean
	/**
	 * An action that destroys something (Delete): the row's label and glyph read
	 * in the danger colour, and the row carries `data-destructive`.
	 */
	destructive?: boolean
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CommandItem` props verbatim (`value`, `label` (the row's text, and
 * what the search matches), `keywords`, `disabled`, `shortcut` (runs it, and
 * shows as keycaps), `page`, `index`, `onSelect`, `render`, and the row's
 * native attributes), plus Glaze's data props. `children` is withheld: Glaze
 * designs the row (icon, label with its match marks, description, keycaps,
 * chevron). Free-form rows use `@ui-sdk/solid/command`.
 */
export type CommandItemProps = Omit<
	ComponentProps<typeof Sdk.CommandItem>,
	keyof CommandItemOwn | 'children'
> &
	CommandItemOwn

/**
 * A command row: muted until highlighted, the part the search matched in the
 * foreground weight, its shortcut as keycaps, dimmed while its action runs.
 */
export function CommandItem(props: CommandItemProps) {
	const rest = omit(
		props,
		'icon',
		'description',
		'action',
		'keywords',
		'opensPage',
		'destructive',
		'styles',
		'class',
		'style',
	)
	const Icon = dynamic(() => props.icon)
	const look = () => commandStyle({ described: !!props.description })
	const command = useContext(CommandContext)
	const row = Symbol('command row')
	// While highlighted, the row tells the footer what Enter does to it: its
	// action, or its label.
	const report = (state: Sdk.CommandItemState) =>
		createEffect(
			() => (state.highlighted ? (props.action ?? props.label) : undefined),
			(action) => {
				if (!command) return
				// Clear only this row's report, through the setter's previous value:
				// `apply` is untracked, so reading `lit()` here would be a strict read.
				const release = () =>
					command.setLit((lit) => (lit?.row === row ? undefined : lit))
				if (action !== undefined) command.setLit({ row, action })
				else release()
				return release
			},
		)
	const text = () => (
		<Sdk.CommandItemText {...look().itemText()}>
			{(state: Sdk.CommandItemTextState) => (
				<For each={state.segments}>
					{(segment) =>
						segment.match ? (
							<mark {...look().mark()}>{segment.text}</mark>
						) : (
							segment.text
						)
					}
				</For>
			)}
		</Sdk.CommandItemText>
	)
	return (
		<Sdk.CommandItem
			{...rest}
			// The search matches the description too.
			keywords={
				props.description
					? [...(props.keywords ?? []), props.description]
					: props.keywords
			}
			data-destructive={props.destructive ? '' : undefined}
			{...withStyleX(() => look().item(props.styles), props)}
		>
			{(state: Sdk.CommandItemState) => {
				report(state)
				return (
					<>
						<Show when={props.icon}>
							<Sdk.CommandItemIcon {...look().itemIcon()}>
								<Icon {...decorative} {...look().itemIconGlyph()} />
							</Sdk.CommandItemIcon>
						</Show>
						<Show when={props.description} fallback={text()}>
							{(description) => (
								<span {...look().itemLabel()}>
									{text()}
									<span {...look().itemDescription()}>{description()}</span>
								</span>
							)}
						</Show>
						<Show when={props.shortcut}>
							{(shortcut) => (
								<Sdk.CommandShortcut
									{...look().shortcut()}
									render={(part) => <KeyCaps {...part} keys={shortcut()} />}
								/>
							)}
						</Show>
						<Show when={props.opensPage || props.page}>
							<IconChevronRight aria-hidden="true" {...look().pageGlyph()} />
						</Show>
					</>
				)
			}}
		</Sdk.CommandItem>
	)
}

type CommandGroupOwn = {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

export type CommandGroupProps = Omit<
	ComponentProps<typeof Sdk.CommandGroup>,
	keyof CommandGroupOwn
> &
	CommandGroupOwn

/** A group of commands, named by its `CommandGroupLabel`. */
export function CommandGroup(props: CommandGroupProps) {
	return (
		<Sdk.CommandGroup
			{...omit(props, 'styles')}
			{...withStyleX(() => commandStyle().group(props.styles), props)}
		/>
	)
}

type CommandGroupLabelOwn = {
	/** StyleX overrides for the group label, composed after Glaze's. */
	styles?: StyleArg
}

export type CommandGroupLabelProps = Omit<
	ComponentProps<typeof Sdk.CommandGroupLabel>,
	keyof CommandGroupLabelOwn
> &
	CommandGroupLabelOwn

/** The group's heading (muted caption), which names the group. */
export function CommandGroupLabel(props: CommandGroupLabelProps) {
	return (
		<Sdk.CommandGroupLabel
			{...omit(props, 'styles')}
			{...withStyleX(() => commandStyle().groupLabel(props.styles), props)}
		/>
	)
}

type CommandSeparatorOwn = {
	/** StyleX overrides for the separator, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CommandSeparator` props verbatim, without `children`: a line has no
 * content.
 */
export type CommandSeparatorProps = Omit<
	ComponentProps<typeof Sdk.CommandSeparator>,
	keyof CommandSeparatorOwn | 'children'
> &
	CommandSeparatorOwn

/** A hairline between commands or groups, hidden from screen readers. */
export function CommandSeparator(props: CommandSeparatorProps) {
	return (
		<Sdk.CommandSeparator
			{...omit(props, 'styles')}
			{...withStyleX(() => commandStyle().separator(props.styles), props)}
		/>
	)
}

type CommandTabsOwn = {
	/** The tabs, in order. */
	tabs: readonly CommandTab[]
	/** The selected tab's `value`: state you own; derive the rows from it. */
	value: string
	/** Called with the next tab's `value` on a click or ← / → in the field. */
	onValueChange: (value: string) => void
	/** Names the tab row. Default: `Filter results`. */
	'aria-label'?: string
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * The row's `<div>` attributes and handlers, plus the tabs as data. The tabs
 * are Glaze's compact `Tabs` (a tab row that filters the list, so it controls no
 * panel). The row holds no other content: filters go in a `CommandFilters`
 * beside it.
 */
export type CommandTabsProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof CommandTabsOwn | 'onChange' | 'children'
> &
	CommandTabsOwn

/**
 * Tabs under the field that narrow the list: click one, or press ← / → in the
 * field (wrapping). A pick never takes focus from the field.
 */
export function CommandTabs(props: CommandTabsProps) {
	const rest = omit(
		props,
		'tabs',
		'value',
		'onValueChange',
		'aria-label',
		'styles',
		'class',
		'style',
	)
	const command = useContext(CommandContext)
	const look = () => commandStyle({ size: command?.size() })
	let row: HTMLDivElement | undefined
	createEffect(
		() => ({
			tabs: props.tabs,
			value: props.value,
			onValueChange: props.onValueChange,
		}),
		(mounted) => {
			command?.setTabs(mounted)
			return () => command?.setTabs(undefined)
		},
	)
	return (
		<div
			{...rest}
			ref={[rest.ref, (element: HTMLDivElement) => (row = element)]}
			data-command-bar=""
			class={[look().bar(props.styles).class, props.class]}
			style={mergeStyle(look().bar(props.styles).style, props.style)}
		>
			<div
				{...look().barTabs()}
				// UI SDK focuses a pressed tab; a pointer press on any tab, the
				// selected one too, hands focus back to the field so typing goes
				// on (a keyboard pick stays on the tab).
				onClick={(event) => {
					if (event.detail === 0) return
					if (!(event.target as Element).closest('[role="tab"]')) return
					row?.parentElement
						?.querySelector<HTMLElement>('[role="combobox"]')
						?.focus({ preventScroll: true })
				}}
			>
				<Tabs
					size="compact"
					value={props.value}
					onValueChange={(next) => {
						if (next !== null) props.onValueChange(next)
					}}
				>
					<TabsList aria-label={props['aria-label'] ?? 'Filter results'}>
						<For each={props.tabs}>
							{(tab) => (
								<TabsTab value={tab.value} label={tab.label} icon={tab.icon} />
							)}
						</For>
					</TabsList>
				</Tabs>
			</div>
		</div>
	)
}

type CommandFiltersOwn = {
	/** The controls: borderless Selects, ghost Buttons; they render compact. */
	children?: JSX.Element
	/** StyleX overrides for the bar, composed after Glaze's. */
	styles?: StyleArg
}

/** The bar's `<div>` attributes and handlers; `children` are its controls. */
export type CommandFiltersProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof CommandFiltersOwn
> &
	CommandFiltersOwn

/**
 * A frameless bar of compact controls under the field (or under a
 * `CommandTabs` row): the app's filters for the list, on the panel's surface.
 */
export function CommandFilters(props: CommandFiltersProps) {
	const rest = omit(props, 'children', 'styles', 'class', 'style')
	const command = useContext(CommandContext)
	const look = () => commandStyle({ size: command?.size() })
	const root = () => look().filters(props.styles)
	return (
		<div
			{...rest}
			data-command-bar=""
			class={[root().class, props.class]}
			style={mergeStyle(root().style, props.style)}
		>
			<div {...look().filterControls()}>{props.children}</div>
		</div>
	)
}

/** A footer hint: what a key does here. */
export type CommandHint = {
	label: string
	/** The keys, in UI SDK's syntax: a combo (`mod+k`) or separate caps (`['up', 'down']`). */
	keys: string | readonly string[]
}

type CommandFooterOwn = {
	/**
	 * Replaces the default hints (Select ↑ ↓, Tabs ← → while a `CommandTabs`
	 * is mounted, Close Esc inside a Glaze dialog or drawer) and the Enter
	 * hint.
	 */
	hints?: readonly CommandHint[]
	/** StyleX overrides for the strip, composed after Glaze's. */
	styles?: StyleArg
}

/** The strip's `<div>` attributes and handlers, plus its hints as data. */
export type CommandFooterProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof CommandFooterOwn | 'children'
> &
	CommandFooterOwn

/**
 * The hint strip under the list: what the keys do here, and at its trailing
 * edge what Enter does to the highlighted row (its `action`, or its label).
 */
export function CommandFooter(props: CommandFooterProps) {
	const rest = omit(props, 'hints', 'styles', 'class', 'style')
	const command = useContext(CommandContext)
	// Inside a dialog Escape closes it, so the strip says so (FF).
	const inDialog = useInDialog()
	const look = () => commandStyle({ size: command?.size() })
	const hints = (): readonly CommandHint[] =>
		props.hints ?? [
			{ label: 'Select', keys: ['up', 'down'] },
			...(command?.tabs() ? [{ label: 'Tabs', keys: ['left', 'right'] }] : []),
			...(inDialog ? [{ label: 'Close', keys: 'esc' }] : []),
		]
	const action = () => {
		if (props.hints || !command) return undefined
		return command.lit()?.action
	}
	const caps = (keys: CommandHint['keys']) =>
		typeof keys === 'string' ? keys : keys.join('+')
	return (
		<div
			{...rest}
			class={[look().footer(props.styles).class, props.class]}
			style={mergeStyle(look().footer(props.styles).style, props.style)}
		>
			<For each={hints()}>
				{(hint) => (
					<span {...look().footerHint()}>
						<span>{hint.label}</span>
						<KeyCaps keys={caps(hint.keys)} />
					</span>
				)}
			</For>
			<Show when={action()}>
				{(text) => (
					<span {...look().footerAction()}>
						<span {...look().footerActionText()}>{text()}</span>
						<KeyCaps keys="enter" />
					</span>
				)}
			</Show>
		</div>
	)
}
