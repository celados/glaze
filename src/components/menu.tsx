import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import * as Sdk from '@ui-sdk/solid/menu'
import { useShortcutHint } from '@ui-sdk/solid/shortcuts'
import {
	createContext,
	createUniqueId,
	For,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { MenuStyleOptions } from '../stylex/menu'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { withStyleX } from '../stylex/compose'
import { menuStyle, menuStyleList } from '../stylex/menu'
import { menubarStyle } from '../stylex/menubar'
import { KeyCaps } from './kbd'
import { MenubarLookContext } from './menubar'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

// The Fluid dropdown and context menu on UI SDK's Menu
// (docs/ui-sdk-migration/components/menu.md). UI SDK owns the `menu` roles,
// the trigger and the context area (right-click, long press, Shift+F10),
// focus (real focus on the highlighted row), the arrow keys, typeahead,
// submenus with their hover intent and safe path, checkbox and radio rows,
// pending actions, shortcuts (the hint text and `aria-keyshortcuts`; a data
// menu also binds them), placement, dismissal, the sheet presentation and
// presence. Glaze adds the look: the raised popup that scrolls in a
// ScrollArea, the rows (glyph, label, description, tick, dot, chevron) and the
// Fluid popup motion, in CSS. Built from public layers only: `primitives/menu`,
// `stylex/menu` and the ScrollArea component.

export {
	createMenuController,
	type MenuActionDetails,
	type MenuCheckedChangeDetails,
	type MenuContentState,
	type MenuController,
	type MenuData,
	type MenuDataItem,
	type MenuItemState,
	type MenuOpenChangeReason,
	type MenuPayloadChangeReason,
	type MenuTriggerState,
	type MenuValueChangeDetails,
} from '@ui-sdk/solid/menu'

type SizeName = NonNullable<MenuStyleOptions['size']>

type Shared = {
	size: () => SizeName | undefined
	items: () => Sdk.MenuData | undefined
	/** The bar's look when this menu sits in a Glaze `Menubar`. */
	bar: { size: () => SizeName | undefined } | null
}
// Null outside a Glaze `Menu` (a trigger connected by `controller`).
const MenuContext = createContext<Shared | null>(null)

type MenuOwn = {
	/** Pins the popup and its submenus to one density step. */
	size?: SizeName
}

/**
 * UI SDK's `Menu` props verbatim: `open` / `defaultOpen` / `onOpenChange(open,
 * details)`, `onAction(value, details)` for every plain row (a returned Promise
 * keeps the row pending), `onCheckedChange` / `onValueChange` for data menus,
 * `items` (UI SDK's `MenuData`; a `MenuContent` with no children renders them
 * as Glaze rows and UI SDK binds their shortcuts), `modal` (`'pointer'` by
 * default), `loop`, `delay` (the submenu hover wait), `presentation`,
 * `dismissible`, and `controller` (`createMenuController()`). The root renders
 * no element of its own.
 */
export type MenuProps = ComponentProps<typeof Sdk.Menu> & MenuOwn

/** A list of actions and options, opened from a button or a right-click. */
export function Menu(props: MenuProps) {
	const rest = omit(props, 'size')
	const shared: Shared = {
		size: () => props.size,
		items: () => props.items,
		bar: useContext(MenubarLookContext),
	}
	// A menu inside this one's popup is not the bar's.
	return (
		<MenubarLookContext value={null}>
			<MenuContext value={shared}>
				<Sdk.Menu {...rest} />
			</MenuContext>
		</MenubarLookContext>
	)
}

type MenuTriggerOwn = {
	/** StyleX styles for the trigger; in a Menubar, composed after Glaze's. */
	styles?: StyleArg
}

export type MenuTriggerProps = Omit<
	ComponentProps<typeof Sdk.MenuTrigger>,
	keyof MenuTriggerOwn
> &
	MenuTriggerOwn

/**
 * The button that opens the menu; compose a Glaze button through function-form
 * `render` (`render={(props) => <button {...props} {...button()} />}`). In a
 * Glaze `Menubar` it wears the bar's ghost look (`menubarStyle().trigger()`),
 * the app's `class` and `style` composed after it. A trigger outside the menu
 * connects with `controller` and may carry a `payload`; `shortcut` opens the
 * menu from anywhere.
 */
export function MenuTrigger(props: MenuTriggerProps) {
	// Whether the menu is the bar's is fixed when it is created.
	const bar = useContext(MenuContext)?.bar
	const look = () =>
		bar
			? menubarStyle({ size: bar.size() }).trigger(props.styles)
			: stylex.props(props.styles)
	return (
		<Sdk.MenuTrigger
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(look, props)}
		/>
	)
}

export type MenuContextTriggerProps = ComponentProps<
	typeof Sdk.MenuContextTrigger
>

/**
 * An area that opens the menu at a right-click or a long press, and from the
 * keyboard (Shift+F10, the context-menu key) once it is a tab stop
 * (`tabindex={0}`). Its look and content are the app's.
 */
export function MenuContextTrigger(props: MenuContextTriggerProps) {
	return <Sdk.MenuContextTrigger {...props} />
}

type MenuContentOwn = {
	/** Pins the popup to one density step; omitted, it follows Menu's `size`. */
	size?: SizeName
	/**
	 * Styles for the popup (the `menu` element); dynamic recipes work. Floating
	 * (`data-presentation="popover"`) it is at least 160px and its trigger's
	 * width and at most 320px tall; as a sheet UI SDK moves and swipes it.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's content props verbatim (placement `side` / `align` / `sideOffset`
 * (Glaze default 6) / `alignOffset` / `collisionPadding` / `anchor`,
 * `container`, `finalFocus`, `keepMounted`, `render`, the popup's native
 * attributes and handlers), plus Glaze's style props. `children` (the rows) may
 * be a function of the content state; omitted, the menu's `items` render as
 * Glaze rows.
 */
export type MenuContentProps<Payload = unknown> = Omit<
	ComponentProps<typeof Sdk.MenuContent<Payload>>,
	keyof MenuContentOwn
> &
	MenuContentOwn

const defaultSideOffset = 6

/** A menu's rows: items, checkbox and radio items and submenu triggers. */
const menuRows =
	'[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'

function popup<Payload>(
	Part: typeof Sdk.MenuContent,
	props: MenuContentProps<Payload>,
	items: () => Sdk.MenuData | undefined,
) {
	const rest = omit(
		props,
		'size',
		'styles',
		'class',
		'style',
		'children',
		'sideOffset',
	)
	const menu = useContext(MenuContext)
	const look = () => menuStyle({ size: props.size ?? menu?.size() })
	const scroll = menuStyleList()
	const rows = (state: Sdk.MenuContentState<Payload>) => {
		const children = props.children
		if (typeof children === 'function') return children(state)
		if (children !== undefined) return children
		return <DataRows items={items() ?? []} />
	}
	return (
		<Part<Payload>
			{...rest}
			sideOffset={props.sideOffset ?? defaultSideOffset}
			{...withStyleX(() => look().content(props.styles), props)}
		>
			{(state: Sdk.MenuContentState<Payload>) => (
				<ScrollArea styles={scroll.scrollArea}>
					{/* The list owns keyboard focus and scrolls its highlighted row into
					view: its viewport is no tab stop of its own. */}
					<ScrollAreaViewport styles={scroll.scrollViewport} tabindex={-1}>
						<ScrollAreaContent
							styles={scroll.scrollContent}
							ref={motion((element) =>
								attachFluidHover(element, {
									rows: menuRows,
									follow: 'data-highlighted',
									highlight: look().highlight(),
								}),
							)}
						>
							{rows(state)}
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			)}
		</Part>
	)
}

/**
 * The popup: the Fluid popup surface (level-3 shadow), rows that scroll in a
 * ScrollArea, and the Fluid popup motion (enter on the moderate spring, exit on
 * its tween) in CSS.
 */
export function MenuContent<Payload = unknown>(
	props: MenuContentProps<Payload>,
) {
	const menu = useContext(MenuContext)
	return popup(Sdk.MenuContent, props, () => menu?.items())
}

/** UI SDK's `MenuSubContent` props: the same as `MenuContent`'s. */
export type MenuSubContentProps<Payload = unknown> = MenuContentProps<Payload>

/** A submenu's popup: MenuContent's look, beside its trigger. */
export function MenuSubContent<Payload = unknown>(
	props: MenuSubContentProps<Payload>,
) {
	return popup(Sdk.MenuSubContent, props, () => undefined)
}

/** The menu's `items` as Glaze rows, groups, separators and submenus. */
function DataRows(props: { items: Sdk.MenuData }) {
	return (
		<For each={props.items}>
			{(entry) => {
				if (typeof entry === 'string')
					return <MenuItem value={entry} label={entry} />
				if (entry.type === 'separator') return <MenuSeparator />
				if (entry.type === 'group')
					return (
						<MenuGroup>
							<Show when={entry.label}>
								<MenuGroupLabel>{entry.label}</MenuGroupLabel>
							</Show>
							<DataRows items={entry.items} />
						</MenuGroup>
					)
				if (entry.type === 'checkbox')
					return (
						<MenuCheckboxItem
							value={entry.value}
							label={entry.label}
							checked={entry.checked}
							defaultChecked={entry.defaultChecked}
							disabled={entry.disabled}
							closeOnSelect={entry.closeOnSelect}
						/>
					)
				if (entry.type === 'radio-group')
					return (
						<MenuGroup>
							<Show when={entry.label}>
								<MenuGroupLabel>{entry.label}</MenuGroupLabel>
							</Show>
							<MenuRadioGroup
								name={entry.name}
								value={entry.value}
								defaultValue={entry.defaultValue}
							>
								<For each={entry.items}>
									{(radio) => (
										<MenuRadioItem
											value={radio.value}
											label={radio.label}
											disabled={radio.disabled}
										/>
									)}
								</For>
							</MenuRadioGroup>
						</MenuGroup>
					)
				if (entry.type === 'submenu')
					return (
						<MenuSub>
							<MenuSubTrigger label={entry.label} disabled={entry.disabled} />
							<MenuSubContent>
								<DataRows items={entry.items} />
							</MenuSubContent>
						</MenuSub>
					)
				return (
					<MenuItem
						value={entry.value}
						label={entry.label}
						disabled={entry.disabled}
						destructive={entry.destructive}
						shortcut={entry.shortcut}
						closeOnSelect={entry.closeOnSelect}
					/>
				)
			}}
		</For>
	)
}

type RowOwn = {
	/** A glyph before the label, in UI SDK's `MenuItemIcon` (decorative). */
	icon?: IconComponent
	/**
	 * A second line under the label, in the caption size; it describes the row
	 * (`aria-describedby`) without joining its name.
	 */
	description?: string
	/**
	 * Short end-aligned secondary text beside the label (e.g. `"Free"` on a
	 * `"Plan"` row), before any shortcut keycaps or indicator. Truncates with an
	 * ellipsis as space narrows and hides under 3ch so the label never gives way;
	 * describes the row (`aria-describedby`) without joining its name.
	 */
	hint?: string
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/** The glyph, the label, optional description and end-aligned hint of a row. */
function RowText(props: {
	icon?: IconComponent
	label?: string
	description?: string
	descriptionId: string
	hint?: string
	hintId: string
}) {
	const look = () => menuStyle({ hinted: !!props.hint })
	const Icon = dynamic(() => props.icon)
	return (
		<>
			<Show when={props.icon}>
				<Sdk.MenuItemIcon {...look().itemIcon()}>
					<Icon {...look().itemIconGlyph()} />
				</Sdk.MenuItemIcon>
			</Show>
			<span {...look().itemText()}>
				<span {...look().itemLabel()}>{props.label}</span>
				<Show when={props.description}>
					<span
						id={props.descriptionId}
						aria-hidden="true"
						{...look().itemDescription()}
					>
						{props.description}
					</span>
				</Show>
			</span>
			<Show when={props.hint}>
				<span {...look().itemHintSlot()}>
					<span
						id={props.hintId}
						aria-hidden="true"
						title={props.hint}
						{...look().itemHint()}
					>
						{props.hint}
					</span>
				</span>
			</Show>
		</>
	)
}

/**
 * A checkbox or radio row's tick, FF's trailing check: UI SDK's
 * `MenuItemIndicator` kept mounted (a fixed slot at the row's end), the path
 * drawing in when the row is checked and out when it is not.
 */
function RowTick() {
	const look = menuStyle()
	return (
		<Sdk.MenuItemIndicator keepMounted {...look.indicator()}>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				{...look.check()}
			>
				<path d="M4 12L9 17L20 6" pathLength="1" {...look.checkPath()} />
			</svg>
		</Sdk.MenuItemIndicator>
	)
}

/**
 * A row's shortcut as FF keycaps: UI SDK's `MenuShortcut` part (hidden from
 * screen readers) rendered as Glaze's `KeyCaps`, one cap per key, each
 * formatted for the platform by UI SDK (`mod` reads ⌘ on Apple platforms, Ctrl
 * elsewhere).
 */
function RowShortcut(props: { keys: string }) {
	return (
		<Sdk.MenuShortcut
			{...menuStyle().shortcut()}
			render={(part) => <KeyCaps {...part} keys={props.keys} />}
		/>
	)
}

/**
 * `aria-keyshortcuts` for a row's `shortcut`, as UI SDK's item writes it
 * (`useShortcutHint`: the same platform on the server and the first client
 * render). The app's own attribute wins.
 */
function keyShortcuts(own: () => unknown, shortcut: () => string | undefined) {
	const hint = useShortcutHint(() => shortcut() ?? '')
	return () => {
		const mine = own()
		return typeof mine === 'string'
			? mine
			: shortcut()
				? hint.ariaKeyshortcuts()
				: undefined
	}
}

const describedBy = (
	own: unknown,
	descriptionId: string,
	description: string | undefined,
	hintId: string,
	hint: string | undefined,
) =>
	[
		typeof own === 'string' ? own : undefined,
		description ? descriptionId : undefined,
		hint ? hintId : undefined,
	]
		.filter(Boolean)
		.join(' ') || undefined

/**
 * UI SDK's `MenuItem` props verbatim (`value`, `label`, `disabled`,
 * `destructive`, `shortcut`, `closeOnSelect`, `onSelect(event)`, `render`, the
 * row's native attributes and handlers), plus Glaze's data props. `label` is
 * the row's text (UI SDK matches typeahead on it). `children` is withheld:
 * Glaze designs the row (glyph, label, description, the shortcut's keycaps). A
 * link row renders an `<a href>` through `render`; free-form rows use
 * `@ui-sdk/solid/menu`.
 */
export type MenuItemProps = Omit<
	ComponentProps<typeof Sdk.MenuItem>,
	keyof RowOwn | 'children'
> &
	RowOwn

/**
 * A row: muted until highlighted (the soft highlight under the pointer or the
 * keyboard, with a ring while the keyboard drives the list); a destructive row
 * takes the danger ink and highlight; a pending one waits with `aria-busy`.
 */
export function MenuItem(props: MenuItemProps) {
	// `shortcut` does what UI SDK's item does with it in markup (a hint and
	// `aria-keyshortcuts`; a data menu's root binds the keys), drawn as Glaze's
	// keycaps in UI SDK's `MenuShortcut` part rather than its unstyled one.
	const rest = omit(
		props,
		'icon',
		'description',
		'hint',
		'shortcut',
		'styles',
		'class',
		'style',
		'aria-describedby',
		'aria-keyshortcuts',
	)
	const id = createUniqueId()
	const hintId = createUniqueId()
	const keyshortcuts = keyShortcuts(
		() => props['aria-keyshortcuts'],
		() => props.shortcut,
	)
	return (
		<Sdk.MenuItem
			{...rest}
			aria-describedby={describedBy(
				props['aria-describedby'],
				id,
				props.description,
				hintId,
				props.hint,
			)}
			aria-keyshortcuts={keyshortcuts()}
			{...withStyleX(() => menuStyle().item(props.styles), props)}
		>
			<RowText
				icon={props.icon}
				label={props.label}
				description={props.description}
				descriptionId={id}
				hint={props.hint}
				hintId={hintId}
			/>
			<Show when={props.shortcut}>
				{(keys) => <RowShortcut keys={keys()} />}
			</Show>
		</Sdk.MenuItem>
	)
}

type ShortcutHintOwn = {
	/**
	 * The row's keyboard shortcut, shown as keycaps and announced as
	 * `aria-keyshortcuts`, written as a `MenuItem`'s (`mod+1`, `shift+mod+s`). A
	 * hint only: UI SDK binds no keys for checkbox and radio rows, so the app
	 * binds them itself.
	 */
	shortcut?: string
}

/**
 * UI SDK's `MenuCheckboxItem` props verbatim (`value`, `label`, `checked` /
 * `defaultChecked` / `onCheckedChange(checked, details)`, `disabled`,
 * `closeOnSelect`, `render`, …), plus Glaze's data props. `children` is
 * withheld: Glaze designs the row (the tick's slot, glyph, label,
 * description, the shortcut's keycaps).
 */
export type MenuCheckboxItemProps = Omit<
	ComponentProps<typeof Sdk.MenuCheckboxItem>,
	keyof RowOwn | keyof ShortcutHintOwn | 'children'
> &
	RowOwn &
	ShortcutHintOwn

/** A setting row that toggles in place, with a tick that draws in when on. */
export function MenuCheckboxItem(props: MenuCheckboxItemProps) {
	const rest = omit(
		props,
		'icon',
		'description',
		'hint',
		'shortcut',
		'styles',
		'class',
		'style',
		'aria-describedby',
		'aria-keyshortcuts',
	)
	const id = createUniqueId()
	const hintId = createUniqueId()
	const keyshortcuts = keyShortcuts(
		() => props['aria-keyshortcuts'],
		() => props.shortcut,
	)
	return (
		<Sdk.MenuCheckboxItem
			{...rest}
			aria-describedby={describedBy(
				props['aria-describedby'],
				id,
				props.description,
				hintId,
				props.hint,
			)}
			aria-keyshortcuts={keyshortcuts()}
			{...withStyleX(() => menuStyle().item(props.styles), props)}
		>
			<RowText
				icon={props.icon}
				label={props.label}
				description={props.description}
				descriptionId={id}
				hint={props.hint}
				hintId={hintId}
			/>
			<Show when={props.shortcut}>
				{(keys) => <RowShortcut keys={keys()} />}
			</Show>
			<RowTick />
		</Sdk.MenuCheckboxItem>
	)
}

export type MenuRadioGroupProps<T extends string = string> = ComponentProps<
	typeof Sdk.MenuRadioGroup<T>
>

/**
 * A set of radio rows, one chosen: UI SDK's `MenuRadioGroup`, unchanged
 * (`value` / `defaultValue` / `onValueChange(value, details)`, `name`).
 */
export function MenuRadioGroup<T extends string = string>(
	props: MenuRadioGroupProps<T>,
) {
	return <Sdk.MenuRadioGroup<T> {...props} />
}

/**
 * UI SDK's `MenuRadioItem` props verbatim (`value`, `label`, `disabled`,
 * `closeOnSelect`, `render`, …), plus Glaze's data props. `children` is
 * withheld: Glaze designs the row (the tick's slot, glyph, label, description,
 * the shortcut's keycaps).
 */
export type MenuRadioItemProps = Omit<
	ComponentProps<typeof Sdk.MenuRadioItem>,
	keyof RowOwn | keyof ShortcutHintOwn | 'children'
> &
	RowOwn &
	ShortcutHintOwn

/** A row of a radio group: a neutral fill and a trailing tick when chosen. */
export function MenuRadioItem(props: MenuRadioItemProps) {
	const rest = omit(
		props,
		'icon',
		'description',
		'hint',
		'shortcut',
		'styles',
		'class',
		'style',
		'aria-describedby',
		'aria-keyshortcuts',
	)
	const id = createUniqueId()
	const hintId = createUniqueId()
	const keyshortcuts = keyShortcuts(
		() => props['aria-keyshortcuts'],
		() => props.shortcut,
	)
	return (
		<Sdk.MenuRadioItem
			{...rest}
			aria-describedby={describedBy(
				props['aria-describedby'],
				id,
				props.description,
				hintId,
				props.hint,
			)}
			aria-keyshortcuts={keyshortcuts()}
			{...withStyleX(() => menuStyle().item(props.styles), props)}
		>
			<RowText
				icon={props.icon}
				label={props.label}
				description={props.description}
				descriptionId={id}
				hint={props.hint}
				hintId={hintId}
			/>
			<Show when={props.shortcut}>
				{(keys) => <RowShortcut keys={keys()} />}
			</Show>
			<RowTick />
		</Sdk.MenuRadioItem>
	)
}

export type MenuSubProps = ComponentProps<typeof Sdk.MenuSub>

/**
 * A submenu: UI SDK's `MenuSub`, unchanged (`open` / `defaultOpen` /
 * `onOpenChange`, `loop`, `delay`). Put a `MenuSubTrigger` and a
 * `MenuSubContent` inside.
 */
export function MenuSub(props: MenuSubProps) {
	return <Sdk.MenuSub {...props} />
}

type MenuSubTriggerOwn = RowOwn & {
	/** The row's text. */
	label?: string
}

/**
 * UI SDK's `MenuSubTrigger` props verbatim (`disabled`, `render`, …), plus
 * Glaze's data props. `children` is withheld: Glaze designs the row (glyph,
 * label, description, the chevron pointing the way the submenu opens).
 */
export type MenuSubTriggerProps = Omit<
	ComponentProps<typeof Sdk.MenuSubTrigger>,
	keyof MenuSubTriggerOwn | 'children'
> &
	MenuSubTriggerOwn

/**
 * The row that opens its submenu on hover intent, a press, or the arrow key
 * toward it; it stays highlighted while the submenu is open.
 */
export function MenuSubTrigger(props: MenuSubTriggerProps) {
	const rest = omit(
		props,
		'icon',
		'label',
		'description',
		'hint',
		'styles',
		'class',
		'style',
		'aria-describedby',
	)
	const id = createUniqueId()
	const hintId = createUniqueId()
	const look = menuStyle()
	return (
		<Sdk.MenuSubTrigger
			{...rest}
			aria-describedby={describedBy(
				props['aria-describedby'],
				id,
				props.description,
				hintId,
				props.hint,
			)}
			{...withStyleX(() => menuStyle().item(props.styles), props)}
		>
			<RowText
				icon={props.icon}
				label={props.label}
				description={props.description}
				descriptionId={id}
				hint={props.hint}
				hintId={hintId}
			/>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				{...look.chevron()}
			>
				<path d="m9 18 6-6-6-6" />
			</svg>
		</Sdk.MenuSubTrigger>
	)
}

type MenuGroupOwn = {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

export type MenuGroupProps = Omit<
	ComponentProps<typeof Sdk.MenuGroup>,
	keyof MenuGroupOwn
> &
	MenuGroupOwn

/** A group of rows, named by its `MenuGroupLabel`. */
export function MenuGroup(props: MenuGroupProps) {
	return (
		<Sdk.MenuGroup
			{...omit(props, 'styles')}
			{...withStyleX(() => menuStyle().group(props.styles), props)}
		/>
	)
}

type MenuGroupLabelOwn = {
	/** StyleX overrides for the group label, composed after Glaze's. */
	styles?: StyleArg
}

export type MenuGroupLabelProps = Omit<
	ComponentProps<typeof Sdk.MenuGroupLabel>,
	keyof MenuGroupLabelOwn
> &
	MenuGroupLabelOwn

/** The group's heading (muted caption), which names the group. */
export function MenuGroupLabel(props: MenuGroupLabelProps) {
	return (
		<Sdk.MenuGroupLabel
			{...omit(props, 'styles')}
			{...withStyleX(() => menuStyle().groupLabel(props.styles), props)}
		/>
	)
}

type MenuSeparatorOwn = {
	/** StyleX overrides for the separator, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `MenuSeparator` props verbatim, without `children`: a line has no
 * content.
 */
export type MenuSeparatorProps = Omit<
	ComponentProps<typeof Sdk.MenuSeparator>,
	keyof MenuSeparatorOwn | 'children'
> &
	MenuSeparatorOwn

/** A hairline between rows or groups; not a focus stop. */
export function MenuSeparator(props: MenuSeparatorProps) {
	return (
		<Sdk.MenuSeparator
			{...omit(props, 'styles')}
			{...withStyleX(() => menuStyle().separator(props.styles), props)}
		/>
	)
}
