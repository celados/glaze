import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/select'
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
import type { ControlVariant } from '../stylex/control-frame'
import type { SelectStyleOptions } from '../stylex/select'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import {
	ControlFrame,
	FrameTick,
	useFieldFrame,
} from '../primitives/control-frame'
import { withStyleX } from '../stylex/compose'
import { controlFrameStyle } from '../stylex/control-frame'
import { selectStyle, selectStyleList } from '../stylex/select'
import { IconSearch } from './icons'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

// The Fluid select on UI SDK's Select (docs/ui-sdk-migration/components/select.md).
// UI SDK owns the combobox trigger, the listbox, focus (real focus moves to
// the highlighted row), typeahead on the closed trigger and in the list,
// placement and flipping, dismissal, presence (the list mounts while open and
// stays through its exit), the value (`T | null`, or `T[]` with `multiple`),
// and the form input. Glaze adds the look: the trigger with its chevron, the
// raised list that scrolls in a ScrollArea, the rows with their tick, and the
// Fluid popup motion in CSS. Built from public layers only: `primitives/select`,
// `primitives/control-frame`, `stylex/select`, `stylex/control-frame` and the
// ScrollArea component.

export {
	createSelectController,
	type ListData,
	type ListGroup,
	type ListItem,
	type ListSeparator,
	type SelectContentState,
	type SelectController,
	type SelectDismissReason,
	type SelectItemState,
	type SelectOpenChangeReason,
	type SelectTriggerState,
	type SelectValueChangeReason,
	type SelectValueData,
} from '@ui-sdk/solid/select'

type SizeName = NonNullable<SelectStyleOptions['size']>

type Shared = {
	size: () => SizeName | undefined
	items: () => Sdk.ListData<unknown> | undefined
}
const SelectContext = createContext<Shared>()

type SelectOwn = {
	/**
	 * Pins the trigger and the list to one density step; omitted, both follow the
	 * size theme.
	 */
	size?: SizeName
}

/**
 * UI SDK's `Select` props verbatim (docs: `@ui-sdk/solid`
 * `components/select.md`): `value` / `defaultValue` / `onValueChange(value,
 * details)` (`T | null`, or `T[]` with `multiple`), `items` (labels before the
 * list first opens and in server HTML), `placeholder` (Glaze default
 * "Select…"), `open` / `onOpenChange(open, details)`, `name`, `form`,
 * `required`, `disabled`, `readOnly`, `presentation`, `modal`, `controller`
 * (`createSelectController()`), object values (`itemToValue`, `itemToLabel`,
 * `isItemEqualToValue`). The root renders no element of its own.
 */
export type SelectProps<
	T = string,
	Multiple extends boolean | undefined = false,
> = ComponentProps<typeof Sdk.Select<T, Multiple>> & SelectOwn

/**
 * The second argument of `onValueChange(value, details)`: UI SDK's change
 * details (`reason`, `event`, `cancel()`), with a `SelectValueChangeReason`.
 */
export type SelectValueChangeDetails = Parameters<
	NonNullable<SelectProps['onValueChange']>
>[1]

/**
 * The second argument of `onOpenChange(open, details)`: UI SDK's change details
 * with a `SelectOpenChangeReason` (`'item-press'` when a pick closed the list,
 * which is how an app hears a re-pick of the shown value: see the downstream
 * migration's "Select onSelect").
 */
export type SelectOpenChangeDetails = Parameters<
	NonNullable<SelectProps['onOpenChange']>
>[1]

const defaultPlaceholder = 'Select…'

/**
 * Fluid Functionalism select. Give it `items` (UI SDK's data) so the trigger
 * shows the chosen label before the list has ever opened, in server HTML too;
 * `SelectContent` with no children then renders those items as Glaze rows.
 * Inside a `Field`, UI SDK joins it to the field: the field's label names the
 * trigger, its description and errors describe it, and it takes the field's
 * `name` and `disabled`.
 */
export function Select<
	T = string,
	Multiple extends boolean | undefined = false,
>(props: SelectProps<T, Multiple>) {
	const rest = omit(props, 'size') as ComponentProps<
		typeof Sdk.Select<T, Multiple>
	>
	const shared: Shared = {
		size: () => props.size,
		items: () => props.items as Sdk.ListData<unknown> | undefined,
	}
	return (
		<SelectContext value={shared}>
			<Sdk.Select<T, Multiple>
				{...rest}
				placeholder={props.placeholder ?? defaultPlaceholder}
			/>
		</SelectContext>
	)
}

type SelectTriggerOwn = {
	/**
	 * How the trigger's frame is drawn: `'bordered'` (default), `'borderless'`
	 * (a toolbar or filter bar), or `'underline'` (editorial bottom rule only,
	 * darkened on focus or while open); omitted, inherits the enclosing `Field`'s
	 * `variant`.
	 */
	variant?: ControlVariant
	/**
	 * A fixed glyph before the value. Omitted, the trigger shows the chosen row's
	 * `icon` (UI SDK's `SelectValueIcon`).
	 */
	icon?: IconComponent
	/**
	 * A square, glyph-only trigger for narrow layouts (Glaze addition): shows
	 * `icon` alone, without the value or the chevron. Give it an `aria-label`
	 * naming the control ("Language"); the chosen label stays in the trigger as
	 * visually hidden text.
	 */
	iconOnly?: boolean
	/**
	 * An error message under the trigger: the border turns to the danger color,
	 * the trigger is `aria-invalid` and described by the message. Inside a
	 * `Field`, the field's `invalid` and `FieldError` do the same.
	 */
	error?: string
	/** Size for the trigger alone; prefer `size` on Select so the list matches. */
	size?: SizeName
	/** StyleX overrides for the trigger, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `SelectTrigger` props verbatim (`disabled`, `controller` for a
 * trigger outside the select, `render`, and every `<button>` attribute and
 * handler, which land on the trigger), plus Glaze's data props. `children` is
 * withheld: Glaze designs the trigger's row (icon, value, chevron).
 */
export type SelectTriggerProps = Omit<
	ComponentProps<typeof Sdk.SelectTrigger>,
	keyof SelectTriggerOwn | 'children'
> &
	SelectTriggerOwn

/**
 * The button that opens the list: a `combobox` showing the chosen label (or the
 * placeholder, muted) and a chevron. Typing on it while closed selects the next
 * match, like a native select.
 */
export function SelectTrigger(props: SelectTriggerProps) {
	const rest = omit(
		props,
		'variant',
		'icon',
		'iconOnly',
		'error',
		'size',
		'styles',
		'class',
		'style',
		'aria-invalid',
		'aria-describedby',
	)
	const select = useContext(SelectContext)
	// Inside a Field a framed trigger (`bordered` or `underline`) takes its box
	// from the control frame (focus ring, hover fill, invalid tint, disabled
	// look, the field's success tick beside the chevron): the same box as every
	// control in a field.
	const field = useFieldFrame()
	const variant = () => props.variant ?? field?.variant?.() ?? 'bordered'
	const framed = () => !!field && variant() !== 'borderless'
	const errorId = createUniqueId()
	const describedBy = () =>
		[props['aria-describedby'], props.error ? errorId : undefined]
			.filter(Boolean)
			.join(' ') || undefined
	const look = () =>
		selectStyle({
			size: props.size ?? select?.size(),
			variant: variant(),
			framed: framed(),
			iconOnly: props.iconOnly,
		})
	const frame = () => controlFrameStyle({ flush: true, variant: variant() })
	const Icon = dynamic(() => props.icon)
	const element = () => (
		<Sdk.SelectTrigger
			{...rest}
			aria-invalid={props.error ? 'true' : props['aria-invalid']}
			aria-describedby={describedBy()}
			data-frame-control={framed() ? '' : undefined}
			{...withStyleX(() => look().trigger(props.styles), props)}
		>
			<Show
				when={props.icon}
				fallback={<Sdk.SelectValueIcon {...look().valueIcon()} />}
			>
				<Icon strokeWidth={1.5} {...look().icon()} />
			</Show>
			<Sdk.SelectValue {...look().value()} />
			<Show when={!props.iconOnly}>
				<Show when={framed()}>
					<FrameTick {...frame().tick()} path={frame().tickPath()} />
				</Show>
				<svg
					width="16"
					height="16"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
					{...look().chevron()}
				>
					<path d="M6 9l6 6 6-6" />
				</svg>
			</Show>
		</Sdk.SelectTrigger>
	)
	return (
		<div {...look().wrapper()}>
			<Show when={framed()} fallback={element()}>
				<ControlFrame {...frame().frame()}>{element()}</ControlFrame>
			</Show>
			<Show when={props.error}>
				<span id={errorId} {...look().error()}>
					{props.error}
				</span>
			</Show>
		</div>
	)
}

type SelectContentOwn = {
	/** Pins the list to one density step; omitted, it follows Select's `size`. */
	size?: SizeName
	/**
	 * Styles for the list's frame (the popup element); dynamic recipes work.
	 * Floating (`data-presentation="popover"`) it is at least as wide as the
	 * trigger and at most 300px tall; as a sheet it spans the bottom of the
	 * screen and UI SDK moves and swipes it.
	 */
	styles?: StyleArg
	/**
	 * A search field at the top of the list (UI SDK's `SelectInput`, FF's
	 * DropdownSearch): typing filters the rows by their label (and `keywords`)
	 * while the arrow keys move through what is left, and closing the list
	 * clears it. Groups left empty hide. While the field is empty the rows are
	 * Select's `emptyItems` when given (recent choices).
	 */
	search?: boolean
	/** The search field's name. Default "Search". */
	searchLabel?: string
	/** The search field's placeholder. Default "Search…". */
	searchPlaceholder?: string
	/** The line shown while the search matches nothing. Default "No results." */
	emptyText?: string
}

/**
 * UI SDK's `SelectContent` props verbatim: placement (`side`, `align` (UI SDK's
 * Select default is `start`), `sideOffset` (Glaze default 6), `alignOffset`,
 * `collisionPadding`, `anchor`), `container`, `alignItemWithTrigger`,
 * `keepMounted`, `render`, and the popup's native attributes and handlers, plus
 * Glaze's style props. `children` (the rows) may be a function of the content
 * state; omitted, the select's `items` render as Glaze rows.
 */
export type SelectContentProps = Omit<
	ComponentProps<typeof Sdk.SelectContent>,
	keyof SelectContentOwn
> &
	SelectContentOwn

const defaultSideOffset = 6

/**
 * The list: the Fluid popup surface (popover layer, level-3 shadow), rows that
 * scroll in a ScrollArea with a scroll fade, and the Fluid popup motion (enter
 * on the moderate spring, exit on its tween) in CSS.
 */
export function SelectContent(props: SelectContentProps) {
	const rest = omit(
		props,
		'size',
		'styles',
		'class',
		'style',
		'children',
		'sideOffset',
		'search',
		'searchLabel',
		'searchPlaceholder',
		'emptyText',
	)
	const select = useContext(SelectContext)
	let searchInput: HTMLInputElement | undefined
	const size = () => props.size ?? select?.size()
	const look = () => selectStyle({ size: size() })
	// Glaze's ScrollArea takes the lists, composed with its own on one element.
	const scroll = selectStyleList()
	// The default rows: the select's `items`, or with `search` the list's
	// active collection, which is `emptyItems` while the field is empty.
	const rows = (
		state: Sdk.SelectContentState,
		data: () => Sdk.ListData<unknown>,
	) => {
		const children = props.children
		if (typeof children === 'function') return children(state)
		if (children !== undefined) return children
		return <DataRows items={data()} />
	}
	return (
		<Sdk.SelectContent
			{...rest}
			sideOffset={props.sideOffset ?? defaultSideOffset}
			{...withStyleX(() => look().content(props.styles), props)}
		>
			{(state: Sdk.SelectContentState) => (
				<>
					<Show when={props.search}>
						<div
							{...look().search()}
							// The whole band is the field: a press on its padding or the
							// glyph puts the caret in the input.
							onPointerDown={(event) => {
								if (event.target === searchInput) return
								event.preventDefault()
								searchInput?.focus()
							}}
						>
							<IconSearch
								aria-hidden="true"
								strokeWidth={1.5}
								{...look().searchIcon()}
							/>
							<Sdk.SelectInput
								ref={(element: HTMLInputElement) => {
									searchInput = element
								}}
								aria-label={props.searchLabel ?? 'Search'}
								placeholder={props.searchPlaceholder ?? 'Search…'}
								{...look().searchInput()}
							/>
						</div>
					</Show>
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
										highlight: look().highlight(),
									}),
								)}
							>
								<Show
									when={props.search}
									fallback={rows(state, () => select?.items() ?? [])}
								>
									<Sdk.SelectEmpty {...look().empty()}>
										{props.emptyText ?? 'No results.'}
									</Sdk.SelectEmpty>
									<Sdk.SelectList {...look().list()}>
										{(list: Sdk.SelectContentState) =>
											rows(list, () => list.items)
										}
									</Sdk.SelectList>
								</Show>
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				</>
			)}
		</Sdk.SelectContent>
	)
}

/** The select's `items` as Glaze rows, groups and separators. */
function DataRows(props: { items: Sdk.ListData<unknown> }) {
	return (
		<For each={props.items}>
			{(item) => {
				if (typeof item === 'string')
					return <SelectItem value={item} label={item} />
				if ('type' in item && item.type === 'separator')
					return <SelectSeparator />
				if ('type' in item && item.type === 'group')
					return (
						<SelectGroup>
							<Show when={item.label}>
								<SelectGroupLabel>{item.label}</SelectGroupLabel>
							</Show>
							<DataRows items={item.items as Sdk.ListData<unknown>} />
						</SelectGroup>
					)
				const row = item as Sdk.ListItem<unknown>
				return (
					<SelectItem<unknown>
						value={row.value}
						label={row.label}
						disabled={row.disabled}
					/>
				)
			}}
		</For>
	)
}

type SelectItemOwn = {
	/** A glyph before the label; the trigger shows the chosen row's glyph. */
	icon?: IconComponent
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `SelectItem` props verbatim (`value: T`, `label`, `disabled`,
 * `index` for a virtualized list, `render`, and the row's native attributes and
 * handlers), plus Glaze's data props. `children` is withheld: Glaze designs the
 * row (icon, label, tick); `label` is its text (omitted, the label from the
 * select's `items`). Free-form rows use `@ui-sdk/solid/select` directly.
 */
export type SelectItemProps<T = string> = Omit<
	ComponentProps<typeof Sdk.SelectItem<T>>,
	keyof SelectItemOwn | 'children'
> &
	SelectItemOwn

/**
 * An option row: muted text that lights (foreground) when highlighted or
 * chosen, the soft highlight under the pointer or the keyboard, the stronger
 * background on the chosen row, a keyboard ring while the keyboard drives the
 * list, and a tick that draws in on the chosen row.
 */
export function SelectItem<T = string>(props: SelectItemProps<T>) {
	const rest = omit(props, 'icon', 'styles', 'class', 'style')
	const Icon = dynamic(() => props.icon)
	const look = selectStyle()
	return (
		<Sdk.SelectItem<T>
			{...rest}
			{...withStyleX(() => look.item(props.styles), props)}
		>
			<Show when={props.icon}>
				<Sdk.SelectItemIcon {...look.itemIcon()}>
					<Icon {...look.itemIconGlyph()} />
				</Sdk.SelectItemIcon>
			</Show>
			<span {...look.itemText()}>
				<Sdk.SelectItemText>
					{(state: Sdk.SelectItemTextState) => (
						// UI SDK's match marks while a `search` filters the list.
						<For each={state.segments}>
							{(segment) =>
								segment.match ? (
									<mark {...look.mark()}>{segment.text}</mark>
								) : (
									segment.text
								)
							}
						</For>
					)}
				</Sdk.SelectItemText>
			</span>
			<Sdk.SelectItemIndicator keepMounted {...look.itemIndicator()}>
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
			</Sdk.SelectItemIndicator>
		</Sdk.SelectItem>
	)
}

type SelectGroupOwn = {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

export type SelectGroupProps = Omit<
	ComponentProps<typeof Sdk.SelectGroup>,
	keyof SelectGroupOwn
> &
	SelectGroupOwn

/** A group of rows, named by its `SelectGroupLabel`. */
export function SelectGroup(props: SelectGroupProps) {
	return (
		<Sdk.SelectGroup
			{...omit(props, 'styles')}
			{...withStyleX(() => selectStyle().group(props.styles), props)}
		/>
	)
}

type SelectGroupLabelOwn = {
	/** StyleX overrides for the group label, composed after Glaze's. */
	styles?: StyleArg
}

export type SelectGroupLabelProps = Omit<
	ComponentProps<typeof Sdk.SelectGroupLabel>,
	keyof SelectGroupLabelOwn
> &
	SelectGroupLabelOwn

/** The group's heading (muted caption), which names the group. */
export function SelectGroupLabel(props: SelectGroupLabelProps) {
	return (
		<Sdk.SelectGroupLabel
			{...omit(props, 'styles')}
			{...withStyleX(() => selectStyle().groupLabel(props.styles), props)}
		/>
	)
}

type SelectSeparatorOwn = {
	/** StyleX overrides for the separator, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `SelectSeparator` props verbatim, without `children`: a line has no
 * content.
 */
export type SelectSeparatorProps = Omit<
	ComponentProps<typeof Sdk.SelectSeparator>,
	keyof SelectSeparatorOwn | 'children'
> &
	SelectSeparatorOwn

/** A hairline between rows or groups, hidden from screen readers. */
export function SelectSeparator(props: SelectSeparatorProps) {
	return (
		<Sdk.SelectSeparator
			{...omit(props, 'styles')}
			{...withStyleX(() => selectStyle().separator(props.styles), props)}
		/>
	)
}
