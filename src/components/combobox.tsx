import { dynamic, type JSX } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/combobox'
import {
	createContext,
	createSignal,
	createUniqueId,
	For,
	omit,
	Show,
	untrack,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { ComboboxStyleOptions } from '../stylex/combobox'
import type { StyleArg } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import {
	ControlFrame,
	FrameTick,
	useFieldFrame,
} from '../primitives/control-frame'
import { comboboxStyle, comboboxStyleList } from '../stylex/combobox'
import { withStyleX } from '../stylex/compose'
import { controlFrameStyle } from '../stylex/control-frame'
import { IconChevronDown, IconPlus, IconX } from './icons'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

// The Fluid combobox on UI SDK's Combobox (docs/ui-sdk-migration/components/
// combobox.md). UI SDK owns the input with its `combobox` role, filtering and
// match marks, the highlight (focus stays in the input, `aria-activedescendant`
// names the row), the value (`T | null`, or `T[]` with `multiple`), the chips
// and their keys, the create row, placement, dismissal, presence and the form
// input. Glaze adds the look: the control-frame box with a clear button and a
// turning chevron, the chips of a multiple selection, the raised list of the
// Select with its rows, ticks and marks, and the popup motion in CSS. Built
// from public layers only: `primitives/combobox`, `primitives/control-frame`,
// `stylex/combobox`, `stylex/control-frame` and the ScrollArea component.

export {
	createComboboxController,
	type ComboboxContentState,
	type ComboboxController,
	type ComboboxDismissReason,
	type ComboboxItemState,
	type ComboboxOpenChangeReason,
	type ComboboxQueryChangeReason,
	type ComboboxValueChangeReason,
	type ListData,
	type ListGroup,
	type ListItem,
	type ListSeparator,
} from '@ui-sdk/solid/combobox'

type SizeName = NonNullable<ComboboxStyleOptions['size']>

type Shared = {
	size: () => SizeName | undefined
	items: () => Sdk.ListData<unknown> | undefined
	multiple: () => boolean
	/** `hideSelected` has emptied the list with nothing typed. */
	allSelected: () => boolean
	/** The box the list lines up with and matches in width. */
	anchor: () => HTMLElement | undefined
	setAnchor: (el: HTMLElement) => void
}
const ComboboxContext = createContext<Shared>()

type ComboboxOwn = {
	/**
	 * Pins the input and the list to one density step; omitted, both follow the
	 * size theme.
	 */
	size?: SizeName
	/**
	 * With `multiple` and `items`: chosen items leave the list, so it reads as
	 * what is left to add; the chips are then the only way to deselect. They
	 * leave `emptyItems` too (once none is left there, the rest of `items`
	 * shows). A pick the app cancels in `onValueChange` stays in the list.
	 * `ComboboxContent`'s `allSelectedText` shows once every item is chosen.
	 * Default false.
	 */
	hideSelected?: boolean
}

/** The data less the values `picked` holds; groups left empty go too. */
function withoutPicked(
	data: Sdk.ListData<unknown>,
	picked: (value: unknown) => boolean,
): Sdk.ListData<unknown> {
	const out: Sdk.ListData<unknown> = []
	for (const entry of data) {
		if (typeof entry === 'string') {
			if (!picked(entry)) out.push(entry)
		} else if ('type' in entry && entry.type === 'group') {
			const items = withoutPicked(entry.items as Sdk.ListData<unknown>, picked)
			if (items.length) out.push({ ...entry, items } as (typeof data)[number])
		} else if ('type' in entry && entry.type === 'separator') out.push(entry)
		else if (!picked((entry as Sdk.ListItem<unknown>).value)) out.push(entry)
	}
	return out
}

/** Every item's label by value, for chips whose rows `hideSelected` took out. */
function labelOf(
	data: Sdk.ListData<unknown>,
	value: unknown,
): string | undefined {
	for (const entry of data) {
		if (typeof entry === 'string') {
			if (entry === value) return entry
		} else if ('type' in entry && entry.type === 'group') {
			const label = labelOf(entry.items as Sdk.ListData<unknown>, value)
			if (label !== undefined) return label
		} else if (!('type' in entry && entry.type === 'separator')) {
			const item = entry as Sdk.ListItem<unknown>
			if (item.value === value) return item.label ?? String(item.value)
		}
	}
	return undefined
}

/**
 * UI SDK's `Combobox` props verbatim (docs: `@ui-sdk/solid`
 * `components/combobox.md`): `value` / `defaultValue` / `onValueChange(value,
 * details)` (`T | null`, or `T[]` with `multiple`), `query` / `defaultQuery` /
 * `onQueryChange`, `open` / `onOpenChange(open, details)`, `items` and
 * `emptyItems` (labels before the list first opens, and Glaze's rows),
 * `filter`, `autoHighlight`, `allowCustomValue`, `keepQuery`, `maxSelected`,
 * `status`, `loop`, `modal`, `presentation`, `name`, `form`, `required`,
 * `disabled`, `readOnly`, `controller` (`createComboboxController()`), object
 * values (`itemToValue`, `itemToLabel`, `isItemEqualToValue`). The root renders
 * no element of its own.
 */
export type ComboboxProps<
	T = string,
	Multiple extends boolean | undefined = false,
> = ComponentProps<typeof Sdk.Combobox<T, Multiple>> & ComboboxOwn

/**
 * Fluid Functionalism combobox: a text field that filters a list and chooses
 * one option, or several with `multiple`. Give it `items` (UI SDK's data) so
 * the input shows the chosen label before the list has opened, in server HTML
 * too; `ComboboxContent` with no children then renders those items as Glaze
 * rows. Inside a `Field`, UI SDK joins it to the field (label, description,
 * errors, `name`, `disabled`).
 */
export function Combobox<
	T = string,
	Multiple extends boolean | undefined = false,
>(props: ComboboxProps<T, Multiple>) {
	const rest = omit(
		props,
		'size',
		'hideSelected',
		'items',
		'emptyItems',
		'itemToLabel',
		'onValueChange',
		'onQueryChange',
	) as ComponentProps<typeof Sdk.Combobox<T, Multiple>>
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	// `hideSelected` follows the chosen values: the app's `value` while it
	// controls them, else the picks UI SDK accepts. A pick is recorded only after
	// the app's `onValueChange` ran and left it standing: `details.cancel()` there
	// keeps UI SDK's value, so the option stays. (A controller's `getValue()` is a
	// read, not a reactive source.)
	const [picks, setPicks] = createSignal<unknown>(
		untrack(() => props.defaultValue),
	)
	const chosen = () => (props.value !== undefined ? props.value : picks())
	const onValueChange = ((
		value: unknown,
		details: { readonly canceled: boolean },
	) => {
		;(props.onValueChange as ((v: unknown, d: unknown) => void) | undefined)?.(
			value,
			details,
		)
		if (!details.canceled) setPicks(() => value)
	}) as ComboboxProps<T, Multiple>['onValueChange']
	const hiding = () => !!props.hideSelected && !!props.multiple && !!props.items
	const all = () => props.items as Sdk.ListData<unknown> | undefined
	const isPicked = (value: unknown) => {
		const list = chosen() as unknown
		if (!Array.isArray(list)) return false
		const same = props.isItemEqualToValue as
			| ((a: unknown, b: unknown) => boolean)
			| undefined
		return list.some((v) => (same ? same(value, v) : Object.is(value, v)))
	}
	const [query, setQuery] = createSignal(
		untrack(() => props.defaultQuery ?? ''),
	)
	const onQueryChange = ((value: string, details: unknown) => {
		setQuery(value)
		;(props.onQueryChange as ((v: string, d: unknown) => void) | undefined)?.(
			value,
			details,
		)
	}) as ComboboxProps<T, Multiple>['onQueryChange']
	const visible = () =>
		hiding() ? withoutPicked(all() ?? [], isPicked) : all()
	// The empty-query suggestions lose the chosen ones too; once none is left,
	// the list falls back to what remains of `items`.
	const suggestions = () => {
		const given = props.emptyItems as Sdk.ListData<unknown> | undefined
		if (!given || !hiding()) return given
		const left = withoutPicked(given, isPicked)
		return left.length ? left : undefined
	}
	const shared: Shared = {
		size: () => props.size,
		items: visible,
		multiple: () => !!props.multiple,
		allSelected: () =>
			hiding() &&
			(all()?.length ?? 0) > 0 &&
			(visible()?.length ?? 0) === 0 &&
			(props.query ?? query()) === '',
		anchor,
		setAnchor,
	}
	// Chips of items the list no longer holds keep their labels.
	const itemToLabel = (value: T) =>
		props.itemToLabel?.(value) ?? labelOf(all() ?? [], value) ?? String(value)
	return (
		<ComboboxContext value={shared}>
			<Sdk.Combobox<T, Multiple>
				{...rest}
				items={visible() as ComboboxProps<T, Multiple>['items']}
				emptyItems={suggestions() as ComboboxProps<T, Multiple>['emptyItems']}
				onValueChange={onValueChange}
				onQueryChange={onQueryChange}
				itemToLabel={hiding() || props.itemToLabel ? itemToLabel : undefined}
			/>
		</ComboboxContext>
	)
}

type ComboboxInputOwn = {
	/** A glyph before the text (a search glass). */
	icon?: IconComponent
	/**
	 * A clear button at the end while there is a value or text to clear (UI SDK's
	 * `ComboboxClear`).
	 */
	clearable?: boolean
	/** The clear button's name. Default "Clear". */
	clearLabel?: string
	/**
	 * The name of the chevron that opens and closes the list. It stays out of the
	 * tab order beside the input. Default "Show options".
	 */
	triggerLabel?: string
	/**
	 * A chip's remove button name, from its label (`multiple`). Default `Remove
	 * ${label}`.
	 */
	removeLabel?: (label: string) => string
	/**
	 * An error message under the box: the box turns to the danger ring, the input
	 * is `aria-invalid` and described by the message. Inside a `Field`, the
	 * field's `invalid` and `FieldError` do the same.
	 */
	error?: string
	/**
	 * How the box is drawn: `'bordered'` (the default) is framed at rest;
	 * `'borderless'` is invisible at rest and shows its hairline under the
	 * pointer and while focused (a toolbar, a filter row); `'underline'` draws a
	 * 1px bottom rule only that darkens on `:focus-within`. Omitted, inherits the
	 * enclosing `Field`'s `variant`.
	 */
	variant?: ControlVariant
	/** StyleX overrides for the input, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ComboboxInput` props verbatim (`placeholder`, `autoFocus`,
 * `render`, and every `<input>` attribute and handler but its value, which the
 * combobox owns), plus Glaze's data props. The input fills a Glaze box that
 * draws the clear button, the chevron and, with `multiple`, the chips.
 */
export type ComboboxInputProps = Omit<
	ComponentProps<typeof Sdk.ComboboxInput>,
	keyof ComboboxInputOwn
> &
	ComboboxInputOwn

/**
 * The field: the input in the control-frame box, a clear button, and a chevron
 * that turns while the list is open. With `multiple` the box holds a chip per
 * chosen value (Backspace in the empty input removes the last), and grows a
 * line at a time.
 */
export function ComboboxInput(props: ComboboxInputProps) {
	const rest = omit(
		props,
		'icon',
		'clearable',
		'clearLabel',
		'triggerLabel',
		'removeLabel',
		'error',
		'variant',
		'styles',
		'class',
		'style',
		'aria-invalid',
		'aria-describedby',
	)
	const combobox = useContext(ComboboxContext)
	const field = useFieldFrame()
	const multiple = () => !!combobox?.multiple()
	const variant = () => props.variant ?? field?.variant?.()
	const errorId = createUniqueId()
	const describedBy = () =>
		[props['aria-describedby'], props.error ? errorId : undefined]
			.filter(Boolean)
			.join(' ') || undefined
	const look = () =>
		comboboxStyle({
			size: combobox?.size(),
			variant: variant(),
			clearable: !!props.clearable,
		})
	const frame = controlFrameStyle()
	const Icon = dynamic(() => props.icon)
	const removeLabel = (label: string) =>
		props.removeLabel?.(label) ?? `Remove ${label}`
	const setAnchor = (el: HTMLElement) => combobox?.setAnchor(el)
	const lead = () => (
		<Show when={props.icon}>
			<Icon {...decorative} {...look().icon()} />
		</Show>
	)
	const input = () => (
		<Sdk.ComboboxInput
			{...rest}
			aria-invalid={props.error ? 'true' : props['aria-invalid']}
			aria-describedby={describedBy()}
			data-frame-control=""
			{...withStyleX(
				() => (multiple() ? look().inputInChips : look().input)(props.styles),
				props,
			)}
		/>
	)
	const actions = () => (
		<>
			<Show when={props.clearable}>
				<Sdk.ComboboxClear
					aria-label={props.clearLabel ?? 'Clear'}
					{...look().clear()}
				>
					<IconX aria-hidden="true" {...look().actionIcon()} />
				</Sdk.ComboboxClear>
			</Show>
			<FrameTick {...frame.tick()} path={frame.tickPath()} />
			<Sdk.ComboboxTrigger
				aria-label={props.triggerLabel ?? 'Show options'}
				{...look().trigger()}
			>
				<IconChevronDown aria-hidden="true" {...look().chevron()} />
			</Sdk.ComboboxTrigger>
		</>
	)
	return (
		<div {...look().field()}>
			<Show
				when={multiple()}
				fallback={
					<ControlFrame ref={setAnchor} {...look().frame()}>
						{lead()}
						{input()}
						{actions()}
					</ControlFrame>
				}
			>
				<Sdk.ComboboxChips
					ref={setAnchor}
					render={(chips: JSX.HTMLAttributes<HTMLSpanElement>) => (
						<ControlFrame {...chips} />
					)}
					{...look().chips()}
				>
					{lead()}
					<Sdk.ComboboxValue>
						{(state: Sdk.ComboboxValueState) => (
							<For each={state.value as unknown[]}>
								{(value, index) => (
									<Sdk.ComboboxChip value={value} {...look().chip()}>
										<span {...look().chipText()}>{state.labels[index()]}</span>
										<Sdk.ComboboxChipRemove
											aria-label={removeLabel(state.labels[index()] ?? '')}
											{...look().chipRemove()}
										>
											<IconX aria-hidden="true" {...look().chipRemoveIcon()} />
										</Sdk.ComboboxChipRemove>
									</Sdk.ComboboxChip>
								)}
							</For>
						)}
					</Sdk.ComboboxValue>
					{input()}
					{/* Pinned to the first line's end: chips wrap under them. */}
					<span {...look().chipsActions()}>{actions()}</span>
				</Sdk.ComboboxChips>
			</Show>
			<Show when={props.error}>
				<span id={errorId} {...look().error()}>
					{props.error}
				</span>
			</Show>
		</div>
	)
}

type ComboboxContentOwn = {
	/**
	 * The line shown while nothing matches (UI SDK's `ComboboxEmpty`). Default
	 * "No results."
	 */
	emptyText?: string
	/**
	 * The line shown instead of `emptyText` once Combobox's `hideSelected` has
	 * taken every item out of the list (each is a chip) and nothing is typed.
	 * Default "Everything is selected."
	 */
	allSelectedText?: string
	/** Pins the list to one density step; omitted, it follows Combobox's `size`. */
	size?: SizeName
	/**
	 * Styles for the popup element; dynamic recipes work. Floating it is at least
	 * as wide as the box and at most 300px tall.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `ComboboxContent` props verbatim: placement (`side`, `align`,
 * `sideOffset` (Glaze default 6), `alignOffset`, `collisionPadding`, `anchor`
 * (Glaze default: the box, so the list matches its width)), `container`,
 * `keepMounted`, `render`, and the popup's native attributes and handlers, plus
 * Glaze's data and style props. `children` are the list's rows (a function of
 * the list's state, or composed `ComboboxItem`s and a `ComboboxCreate`);
 * omitted, the combobox's visible `items` render as Glaze rows.
 */
export type ComboboxContentProps = Omit<
	ComponentProps<typeof Sdk.ComboboxContent>,
	keyof ComboboxContentOwn
> &
	ComboboxContentOwn

const defaultSideOffset = 6

/**
 * The list: the Fluid popup surface of the Select, the rows in a ScrollArea
 * with a scroll fade, and one muted line while nothing matches.
 */
export function ComboboxContent(props: ComboboxContentProps) {
	const rest = omit(
		props,
		'emptyText',
		'allSelectedText',
		'size',
		'styles',
		'class',
		'style',
		'children',
		'sideOffset',
		'anchor',
	)
	const combobox = useContext(ComboboxContext)
	const look = () => comboboxStyle({ size: props.size ?? combobox?.size() })
	const scroll = comboboxStyleList()
	const rows = (state: Sdk.ComboboxContentState) => {
		const children = props.children
		if (typeof children === 'function') return children(state)
		if (children !== undefined) return children
		return <ComboboxDataRows items={state.items} />
	}
	return (
		<Sdk.ComboboxContent
			{...rest}
			anchor={props.anchor ?? combobox?.anchor()}
			sideOffset={props.sideOffset ?? defaultSideOffset}
			{...withStyleX(() => look().content(props.styles), props)}
		>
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
						<Sdk.ComboboxEmpty {...look().empty()}>
							{combobox?.allSelected()
								? (props.allSelectedText ?? 'Everything is selected.')
								: (props.emptyText ?? 'No results.')}
						</Sdk.ComboboxEmpty>
						<Sdk.ComboboxList {...look().list()}>
							{(state: Sdk.ComboboxContentState) => rows(state)}
						</Sdk.ComboboxList>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</Sdk.ComboboxContent>
	)
}

/** Visible data items as Glaze rows, groups and separators. */
function ComboboxDataRows(props: { items: Sdk.ListData<unknown> }) {
	return (
		<For each={props.items}>
			{(item) => {
				if (typeof item === 'string')
					return <ComboboxItem value={item} label={item} />
				if ('type' in item && item.type === 'separator')
					return <ComboboxSeparator />
				if ('type' in item && item.type === 'group')
					return (
						<ComboboxGroup>
							<Show when={item.label}>
								<ComboboxGroupLabel>{item.label}</ComboboxGroupLabel>
							</Show>
							<ComboboxDataRows items={item.items as Sdk.ListData<unknown>} />
						</ComboboxGroup>
					)
				const row = item as Sdk.ListItem<unknown>
				return (
					<ComboboxItem<unknown>
						value={row.value}
						label={row.label}
						keywords={row.keywords}
						disabled={row.disabled}
					/>
				)
			}}
		</For>
	)
}

/** A row's text with UI SDK's match marks, drawn by Glaze. */
function MatchText(props: { look: ReturnType<typeof comboboxStyle> }) {
	return (
		<Sdk.ComboboxItemText {...props.look.itemText()}>
			{(state: Sdk.ComboboxItemTextState) => (
				<For each={state.segments}>
					{(segment) =>
						segment.match ? (
							<mark {...props.look.mark()}>{segment.text}</mark>
						) : (
							segment.text
						)
					}
				</For>
			)}
		</Sdk.ComboboxItemText>
	)
}

type ComboboxItemOwn = {
	/** A glyph before the label. */
	icon?: IconComponent
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ComboboxItem` props verbatim (`value: T`, `label` (the row's text,
 * what the input shows once chosen and what filtering matches), `keywords`,
 * `disabled`, `index`, `render`, and the row's native attributes and handlers),
 * plus Glaze's data props. `children` is withheld: Glaze designs the row (icon,
 * label with its match marks, tick). Free-form rows use
 * `@ui-sdk/solid/combobox`.
 */
export type ComboboxItemProps<T = string> = Omit<
	ComponentProps<typeof Sdk.ComboboxItem<T>>,
	keyof ComboboxItemOwn | 'children'
> &
	ComboboxItemOwn

/**
 * An option row: muted text that lights when highlighted or chosen, the part
 * the query matched in the foreground weight, and a tick that draws in on a
 * chosen row.
 */
export function ComboboxItem<T = string>(props: ComboboxItemProps<T>) {
	const rest = omit(props, 'icon', 'styles', 'class', 'style')
	const Icon = dynamic(() => props.icon)
	const look = comboboxStyle()
	return (
		<Sdk.ComboboxItem<T>
			{...rest}
			{...withStyleX(() => look.item(props.styles), props)}
		>
			<Show when={props.icon}>
				<Sdk.ComboboxItemIcon {...look.itemIcon()}>
					<Icon {...decorative} {...look.itemIconGlyph()} />
				</Sdk.ComboboxItemIcon>
			</Show>
			<MatchText look={look} />
			<Sdk.ComboboxItemIndicator keepMounted {...look.itemIndicator()}>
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
			</Sdk.ComboboxItemIndicator>
		</Sdk.ComboboxItem>
	)
}

type ComboboxCreateOwn = {
	/** The row's text from the query. Default `Create “${query}”`. */
	label?: (query: string) => string
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ComboboxCreate` props verbatim (`onCreate(query)`, which may return
 * a Promise that marks the row pending, `minLength`, `render`, and the row's
 * native attributes and handlers), plus Glaze's data props. `children` is
 * withheld: Glaze designs the row (a plus glyph and the label).
 */
export type ComboboxCreateProps = Omit<
	ComponentProps<typeof Sdk.ComboboxCreate>,
	keyof ComboboxCreateOwn | 'children'
> &
	ComboboxCreateOwn

/**
 * The row that offers the query as a new option while no label matches it
 * exactly. It dims while `onCreate`'s Promise runs. Put it in the content's
 * children, after the rows.
 */
export function ComboboxCreate(props: ComboboxCreateProps) {
	const rest = omit(props, 'label', 'styles', 'class', 'style')
	const look = comboboxStyle()
	return (
		<Sdk.ComboboxCreate
			{...rest}
			{...withStyleX(() => look.create(props.styles), props)}
		>
			{(state: Sdk.ComboboxCreateState) => (
				<>
					<IconPlus aria-hidden="true" {...look.createGlyph()} />
					<span {...look.itemText()}>
						{props.label?.(state.query) ?? `Create “${state.query}”`}
					</span>
				</>
			)}
		</Sdk.ComboboxCreate>
	)
}

type ComboboxGroupOwn = {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

export type ComboboxGroupProps = Omit<
	ComponentProps<typeof Sdk.ComboboxGroup>,
	keyof ComboboxGroupOwn
> &
	ComboboxGroupOwn

/** A group of rows, named by its `ComboboxGroupLabel`. */
export function ComboboxGroup(props: ComboboxGroupProps) {
	return (
		<Sdk.ComboboxGroup
			{...omit(props, 'styles')}
			{...withStyleX(() => comboboxStyle().group(props.styles), props)}
		/>
	)
}

type ComboboxGroupLabelOwn = {
	/** StyleX overrides for the group label, composed after Glaze's. */
	styles?: StyleArg
}

export type ComboboxGroupLabelProps = Omit<
	ComponentProps<typeof Sdk.ComboboxGroupLabel>,
	keyof ComboboxGroupLabelOwn
> &
	ComboboxGroupLabelOwn

/** The group's heading (muted caption), which names the group. */
export function ComboboxGroupLabel(props: ComboboxGroupLabelProps) {
	return (
		<Sdk.ComboboxGroupLabel
			{...omit(props, 'styles')}
			{...withStyleX(() => comboboxStyle().groupLabel(props.styles), props)}
		/>
	)
}

type ComboboxSeparatorOwn = {
	/** StyleX overrides for the separator, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ComboboxSeparator` props verbatim, without `children`: a line has
 * no content.
 */
export type ComboboxSeparatorProps = Omit<
	ComponentProps<typeof Sdk.ComboboxSeparator>,
	keyof ComboboxSeparatorOwn | 'children'
> &
	ComboboxSeparatorOwn

/** A hairline between rows or groups, hidden from screen readers. */
export function ComboboxSeparator(props: ComboboxSeparatorProps) {
	return (
		<Sdk.ComboboxSeparator
			{...omit(props, 'styles')}
			{...withStyleX(() => comboboxStyle().separator(props.styles), props)}
		/>
	)
}
