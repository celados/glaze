import type { JSX } from '@solidjs/web'

import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/trigger-menu'
import {
	createContext,
	createUniqueId,
	For,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { TriggerMenuStyleOptions } from '../stylex/trigger-menu'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { withStyleX } from '../stylex/compose'
import { triggerMenuStyle, triggerMenuStyleList } from '../stylex/trigger-menu'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

// The Fluid trigger menu on UI SDK's Trigger Menu
// (docs/ui-sdk-migration/components/trigger-menu.md): suggestions that open at
// the caret when a trigger such as `@`, `/` or `#` is typed, and insert the
// choice into the text. UI SDK owns matching, filtering, loading, the
// highlight (focus stays in the field), insertion and undo, command
// arguments, the hint's place at the caret, the polite status, placement,
// dismissal and presence. Glaze adds the look: Menu's rows in a popup that
// scrolls in a ScrollArea, the empty line, the ghost hint, and the anchored
// popup motion in CSS. The field is the app's: a Glaze `FieldControl`
// rendering the `TriggerMenuInput`, or a TokenInput's editor. Built from public
// layers only: `primitives/trigger-menu`, `stylex/trigger-menu` and the
// ScrollArea component.

export {
	createTriggerMenuController,
	textFieldAdapter,
	type TriggerDefinition,
	type TriggerMenuContentState,
	type TriggerMenuController,
	type TriggerMenuData,
	type TriggerMenuDataItem,
	type TriggerMenuEmptyState,
	type TriggerMenuHintState,
	type TriggerMenuInputState,
	type TriggerMenuItemState,
	type TriggerMenuOpenChangeReason,
	type TriggerMenuQueryChangeReason,
	type TriggerMenuSelectDetails,
	type TriggerMenuStatusState,
} from '@ui-sdk/solid/trigger-menu'

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

type SizeName = NonNullable<TriggerMenuStyleOptions['size']>

const TriggerMenuLookContext = createContext<{
	size: () => SizeName | undefined
}>()

const look = () => {
	const shared = useContext(TriggerMenuLookContext)
	return () => triggerMenuStyle({ size: shared?.size() })
}

type Styled = {
	/** StyleX overrides for the part, composed after Glaze's. */
	styles?: StyleArg
}

type TriggerMenuOwn = {
	/** Pins the popup and its rows to one density step. */
	size?: SizeName
}

/**
 * UI SDK's `TriggerMenu` props verbatim (docs: `@ui-sdk/solid`
 * `components/trigger-menu.md`): `triggers` (each `char` with its `items`, a
 * loader, `boundary`, `filter`, `insert`, …), `open` / `onOpenChange`,
 * `onOpenChangeComplete`, `onQueryChange`, `onSelect`, `status`,
 * `autoHighlight`, `loop`, `shortcut`, `dismissible`, `editor`, `container`,
 * `controller` (`createTriggerMenuController()`) and `children`. The root
 * renders no element of its own. Put a `TriggerMenuContent` inside for Glaze's
 * popup; without one UI SDK renders its own, unstyled.
 */
export type TriggerMenuProps<T = string> = Omit<
	ComponentProps<typeof Sdk.TriggerMenu<T>>,
	keyof TriggerMenuOwn
> &
	TriggerMenuOwn

/** Suggestions opened by a trigger typed in a text field. */
export function TriggerMenu<T = string>(props: TriggerMenuProps<T>) {
	return (
		<TriggerMenuLookContext value={{ size: () => props.size }}>
			<Sdk.TriggerMenu<T> {...omit(props, 'size')} />
		</TriggerMenuLookContext>
	)
}

/**
 * UI SDK's `TriggerMenuInput` props verbatim: a `<textarea>` (an `<input>`
 * through `render`) with every attribute and handler.
 */
export type TriggerMenuInputProps = ComponentProps<typeof Sdk.TriggerMenuInput>

/**
 * The field the menu suggests into, as UI SDK renders it. Its look is the
 * field's: render it through a Glaze `FieldControl` (`render={(props) =>
 * <TriggerMenuInput {...props} />}`), which draws the box and joins the label,
 * description and errors.
 */
export function TriggerMenuInput(props: TriggerMenuInputProps) {
	return <Sdk.TriggerMenuInput {...props} />
}

/**
 * UI SDK's `TriggerMenuHint` props verbatim: without children, the hints of the
 * arguments still to type.
 */
export type TriggerMenuHintProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuHint>,
	keyof Styled
> &
	Styled

/** Ghost text at the caret (`<status>`), muted and hidden from screen readers. */
export function TriggerMenuHint(props: TriggerMenuHintProps) {
	const t = look()
	return (
		<Sdk.TriggerMenuHint
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => t().hint(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `TriggerMenuStatus` props verbatim: without children, the count and
 * the keys once typing pauses; a function of the state says something else.
 */
export type TriggerMenuStatusProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuStatus>,
	keyof Styled
> &
	Styled

/**
 * The polite status, outside the popup, visually hidden (UI SDK: render one,
 * the field never says the count). Give it `styles` to show it.
 */
export function TriggerMenuStatus(props: TriggerMenuStatusProps) {
	const t = look()
	return (
		<Sdk.TriggerMenuStatus
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => t().status(props.styles), props)}
		/>
	)
}

type TriggerMenuContentOwn = Styled & {
	/** Pins the popup to one density step; omitted, it follows TriggerMenu's. */
	size?: SizeName
}

/**
 * UI SDK's `TriggerMenuContent` props verbatim (placement `side` / `align` /
 * `sideOffset` (Glaze default 6) / `alignOffset` / `collisionPadding` /
 * `anchor`, `container`, `keepMounted`, `render`, the popup's attributes and
 * handlers), plus Glaze's style props. `children` (a value or a function of the
 * content state) go inside Glaze's ScrollArea; omitted, a Glaze
 * `TriggerMenuList` renders the current trigger's items.
 */
export type TriggerMenuContentProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuContent>,
	keyof TriggerMenuContentOwn
> &
	TriggerMenuContentOwn

/**
 * The popup at the caret: Menu's surface (level-3 shadow), at most 300px tall
 * and the room UI SDK measured, its body scrolling in a ScrollArea; it unfolds
 * and leaves with the anchored popup motion.
 */
export function TriggerMenuContent(props: TriggerMenuContentProps) {
	const shared = useContext(TriggerMenuLookContext)
	const style = () =>
		triggerMenuStyle({ size: props.size ?? shared?.size() }).content(
			props.styles,
		)
	const scroll = triggerMenuStyleList()
	const body = (state: Sdk.TriggerMenuContentState): JSX.Element => {
		const children = props.children
		if (typeof children === 'function')
			return (children as (state: Sdk.TriggerMenuContentState) => JSX.Element)(
				state,
			)
		if (children !== undefined) return children
		return <TriggerMenuList />
	}
	return (
		<Sdk.TriggerMenuContent
			{...omit(props, 'size', 'styles', 'class', 'style', 'children')}
			sideOffset={props.sideOffset ?? 6}
			{...withStyleX(style, props)}
		>
			{(state: Sdk.TriggerMenuContentState) => (
				<ScrollArea styles={scroll.scrollArea}>
					{/* The list owns keyboard focus and scrolls its highlighted row into
					view: its viewport is no tab stop of its own. */}
					<ScrollAreaViewport styles={scroll.scrollViewport} tabindex={-1}>
						<ScrollAreaContent
							styles={scroll.scrollContent}
							ref={motion((element) =>
								attachFluidHover(element, {
									rows: '[data-slot="trigger-menu-item"]',
									follow: 'data-highlighted',
									highlight: triggerMenuStyle({
										size: props.size ?? shared?.size(),
									}).highlight(),
								}),
							)}
						>
							{body(state)}
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			)}
		</Sdk.TriggerMenuContent>
	)
}

/**
 * UI SDK's `TriggerMenuEmpty` props verbatim: `children` (a value or a function
 * of its state) are the message.
 */
export type TriggerMenuEmptyProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuEmpty>,
	keyof Styled
> &
	Styled

/**
 * One muted line while nothing matches or items load. Rendering it keeps the
 * popup open with no matches (UI SDK's behavior).
 */
export function TriggerMenuEmpty(props: TriggerMenuEmptyProps) {
	const t = look()
	return (
		<Sdk.TriggerMenuEmpty
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => t().empty(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `TriggerMenuList` props verbatim: `children` (a value or a function
 * of the content state, whose `items` are the visible data items); omitted, the
 * current trigger's items render as Glaze rows.
 */
export type TriggerMenuListProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuList>,
	keyof Styled
> &
	Styled

/** The listbox; it fades while newer results load. */
export function TriggerMenuList(props: TriggerMenuListProps) {
	const t = look()
	const rows = (state: Sdk.TriggerMenuContentState): JSX.Element => {
		const children = props.children
		if (typeof children === 'function')
			return (children as (state: Sdk.TriggerMenuContentState) => JSX.Element)(
				state,
			)
		if (children !== undefined) return children
		return <DataRows items={state.items as Sdk.TriggerMenuData<unknown>} />
	}
	return (
		<Sdk.TriggerMenuList
			{...omit(props, 'styles', 'class', 'style', 'children')}
			{...withStyleX(() => t().list(props.styles), props)}
		>
			{(state: Sdk.TriggerMenuContentState) => rows(state)}
		</Sdk.TriggerMenuList>
	)
}

/** The visible data items as Glaze rows, groups and separators. */
function DataRows(props: { items: Sdk.TriggerMenuData<unknown> }) {
	return (
		<For each={props.items}>
			{(entry) => {
				if (typeof entry === 'string')
					return <TriggerMenuItem value={entry} label={entry} />
				if ('type' in entry && entry.type === 'separator')
					return <TriggerMenuSeparator />
				if ('type' in entry && entry.type === 'group')
					return (
						<TriggerMenuGroup>
							<Show when={entry.label}>
								<TriggerMenuGroupLabel>{entry.label}</TriggerMenuGroupLabel>
							</Show>
							<DataRows items={entry.items as Sdk.TriggerMenuData<unknown>} />
						</TriggerMenuGroup>
					)
				const item = entry as Sdk.TriggerMenuDataItem<unknown>
				return (
					<TriggerMenuItem<unknown>
						value={item.value}
						label={item.label}
						keywords={item.keywords}
						disabled={item.disabled}
					/>
				)
			}}
		</For>
	)
}

type TriggerMenuItemOwn = Styled & {
	/** A glyph before the label, in UI SDK's `TriggerMenuItemIcon` (decorative). */
	icon?: IconComponent
	/** Flips the glyph right to left, for one that points a way. */
	mirror?: boolean
	/**
	 * A second line under the label, in the caption size; it describes the row
	 * (`aria-describedby`) without joining its name or what is inserted.
	 */
	description?: string
}

/**
 * UI SDK's `TriggerMenuItem` props verbatim (`value`, `label` (the text shown,
 * matched and inserted), `keywords`, `disabled`, `onSelect(value, details)`,
 * `render`, the row's attributes and handlers), plus Glaze's data props.
 * `children` is withheld: Glaze designs the row (glyph, label, description);
 * free-form rows use `@ui-sdk/solid/trigger-menu`.
 */
export type TriggerMenuItemProps<T = string> = Omit<
	ComponentProps<typeof Sdk.TriggerMenuItem<T>>,
	keyof TriggerMenuItemOwn | 'children'
> &
	TriggerMenuItemOwn

/**
 * A suggestion: muted until highlighted (the soft fill; focus stays in the
 * field); a disabled one can be highlighted, not chosen.
 */
export function TriggerMenuItem<T = string>(props: TriggerMenuItemProps<T>) {
	const t = look()
	const id = createUniqueId()
	const Icon = dynamic(() => props.icon)
	const describedBy = () =>
		[
			typeof props['aria-describedby'] === 'string'
				? props['aria-describedby']
				: undefined,
			props.description ? id : undefined,
		]
			.filter(Boolean)
			.join(' ') || undefined
	return (
		<Sdk.TriggerMenuItem<T>
			{...omit(
				props,
				'icon',
				'mirror',
				'description',
				'styles',
				'class',
				'style',
				'aria-describedby',
			)}
			aria-describedby={describedBy()}
			{...withStyleX(() => t().item(props.styles), props)}
		>
			<Show when={props.icon}>
				<Sdk.TriggerMenuItemIcon mirror={props.mirror} {...t().itemIcon()}>
					<Icon {...decorative} {...t().itemIconGlyph()} />
				</Sdk.TriggerMenuItemIcon>
			</Show>
			<span {...t().itemText()}>
				<span {...t().itemLabel()}>{props.label}</span>
				<Show when={props.description}>
					<span id={id} aria-hidden="true" {...t().itemDescription()}>
						{props.description}
					</span>
				</Show>
			</span>
		</Sdk.TriggerMenuItem>
	)
}

/** UI SDK's `TriggerMenuGroup` props verbatim; its children are the rows. */
export type TriggerMenuGroupProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuGroup>,
	keyof Styled
> &
	Styled

/** A group of suggestions, named by its `TriggerMenuGroupLabel`. */
export function TriggerMenuGroup(props: TriggerMenuGroupProps) {
	const t = look()
	return (
		<Sdk.TriggerMenuGroup
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => t().group(props.styles), props)}
		/>
	)
}

/** UI SDK's `TriggerMenuGroupLabel` props verbatim; its children are the text. */
export type TriggerMenuGroupLabelProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuGroupLabel>,
	keyof Styled
> &
	Styled

/** The group's heading (muted caption), which names the group. */
export function TriggerMenuGroupLabel(props: TriggerMenuGroupLabelProps) {
	const t = look()
	return (
		<Sdk.TriggerMenuGroupLabel
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => t().groupLabel(props.styles), props)}
		/>
	)
}

/** UI SDK's `TriggerMenuSeparator` props verbatim, without `children`. */
export type TriggerMenuSeparatorProps = Omit<
	ComponentProps<typeof Sdk.TriggerMenuSeparator>,
	keyof Styled | 'children'
> &
	Styled

/** A hairline between suggestions or groups, hidden from screen readers. */
export function TriggerMenuSeparator(props: TriggerMenuSeparatorProps) {
	const t = look()
	return (
		<Sdk.TriggerMenuSeparator
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => t().separator(props.styles), props)}
		/>
	)
}
