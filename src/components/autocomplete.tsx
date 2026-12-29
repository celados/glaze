import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/autocomplete'
import {
	createContext,
	createEffect,
	createSignal,
	createUniqueId,
	For,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { AutocompleteStyleOptions } from '../stylex/autocomplete'
import type { StyleArg } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import {
	ControlFrame,
	FrameTick,
	useFieldFrame,
} from '../primitives/control-frame'
import {
	autocompleteStyle,
	autocompleteStyleList,
} from '../stylex/autocomplete'
import { withStyleX } from '../stylex/compose'
import { controlFrameStyle } from '../stylex/control-frame'
import {
	IconArrowDown,
	IconChevronDown,
	IconCornerDownLeft,
	IconX,
} from './icons'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'
import { Spinner } from './spinner'

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

// The Fluid autocomplete on UI SDK's Autocomplete (docs/ui-sdk-migration/
// components/autocomplete.md): a text field whose value is its text, with
// suggestions that fill it in. A separate UI SDK component from Combobox (its
// page, "Autocomplete vs Combobox": the value is the text, anything typed is
// valid), so a separate Glaze component with the combobox's look
// (`stylex/autocomplete`). UI SDK owns the input, filtering and marks, the
// highlight (focus stays in the input), inline completion, open on focus,
// submit, placement, dismissal and presence. Built from public layers only.
//
// FF's Autocomplete design (registry/default/autocomplete-core.tsx,
// craft.md#autocomplete at 80c6f1f): the list's hover and highlight are one
// gliding fill (Combobox's), the matched text is semibold, the highlighted row
// shows ↵, a muted ↓ at the field's end points into the list while nothing is
// highlighted, and loading shows in the field after a beat.

// FF `delay-150`: a search that answers within the beat never shows the
// trailing loading glyph or takes its room.
const LOADING_BEAT_MS = 150

export {
	createAutocompleteController,
	type AutocompleteContentState,
	type AutocompleteController,
	type AutocompleteOpenChangeReason,
	type AutocompleteSubmitDetails,
	type AutocompleteValueChangeReason,
} from '@ui-sdk/solid/autocomplete'

type SizeName = NonNullable<AutocompleteStyleOptions['size']>

type Shared = {
	size: () => SizeName | undefined
	loading: () => boolean
	anchor: () => HTMLElement | undefined
	setAnchor: (el: HTMLElement) => void
}
const AutocompleteContext = createContext<Shared>()

type AutocompleteOwn = {
	/** Pins the field and the list to one density step. */
	size?: SizeName
}

/**
 * UI SDK's `Autocomplete` props verbatim (docs: `@ui-sdk/solid`
 * `components/autocomplete.md`): `value` / `defaultValue` /
 * `onValueChange(value, details)` (the text), `open` / `onOpenChange`,
 * `onSubmit`, `items` and `emptyItems` (Glaze's rows when the content has no
 * children), `filter`, `inlineComplete`, `autoHighlight`, `openOnFocus`,
 * `submitOnSelect`, `status`, `loop`, `modal`, `presentation`, `name`, `form`,
 * `required`, `disabled`, `readOnly`, `controller`. The root renders no element
 * of its own.
 */
export type AutocompleteProps = ComponentProps<typeof Sdk.Autocomplete> &
	AutocompleteOwn

/**
 * Fluid Functionalism autocomplete: a text field with suggestions. Choosing one
 * fills in the text; any text is a valid value, and a form submits the text.
 */
export function Autocomplete(props: AutocompleteProps) {
	const rest = omit(props, 'size')
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	return (
		<AutocompleteContext
			value={{
				size: () => props.size,
				loading: () => props.status === 'loading',
				anchor,
				setAnchor,
			}}
		>
			<Sdk.Autocomplete {...rest} />
		</AutocompleteContext>
	)
}

type AutocompleteInputOwn = {
	/** A glyph before the text (a search glass). */
	icon?: IconComponent
	/** A clear button while there is text (UI SDK's `AutocompleteClear`). */
	clearable?: boolean
	/** The clear button's name. Default "Clear". */
	clearLabel?: string
	/**
	 * A chevron that opens and closes the suggestions (UI SDK's
	 * `AutocompleteTrigger`), named by this text. Omitted, there is none:
	 * suggestions open as the user types.
	 */
	triggerLabel?: string
	/**
	 * An error message under the box: the danger ring, `aria-invalid` and the
	 * message as the input's description.
	 */
	error?: string
	/**
	 * How the box is drawn: `'bordered'` (the default), `'borderless'`, or
	 * `'underline'` (editorial bottom rule only); omitted, inherits the
	 * enclosing `Field`'s `variant`.
	 */
	variant?: ControlVariant
	/** StyleX overrides for the input, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `AutocompleteInput` props verbatim (`placeholder`, `render`, and
 * every `<input>` attribute and handler but its value, which the autocomplete
 * owns), plus Glaze's data props.
 */
export type AutocompleteInputProps = Omit<
	ComponentProps<typeof Sdk.AutocompleteInput>,
	keyof AutocompleteInputOwn
> &
	AutocompleteInputOwn

/**
 * The field: the input in the control-frame box, with an optional clear. While
 * the root's `status` is `"loading"` the input is `aria-busy` and, after a
 * beat, the loading glyph takes the leading glyph's place (or a trailing slot
 * without one). A muted ↓ at its end shows the way into the list while the
 * list is open and nothing in it is highlighted.
 */
export function AutocompleteInput(props: AutocompleteInputProps) {
	const rest = omit(
		props,
		'icon',
		'clearable',
		'clearLabel',
		'triggerLabel',
		'error',
		'variant',
		'styles',
		'class',
		'style',
		'aria-invalid',
		'aria-describedby',
		'aria-busy',
	)
	const autocomplete = useContext(AutocompleteContext)
	const loading = () => autocomplete?.loading() ?? false
	// The trailing loading glyph takes its room only once the beat has passed.
	const [late, setLate] = createSignal(false)
	createEffect(
		() => loading(),
		(on) => {
			if (!on) {
				setLate(false)
				return
			}
			const timer = setTimeout(() => setLate(true), LOADING_BEAT_MS)
			return () => clearTimeout(timer)
		},
	)
	const field = useFieldFrame()
	const variant = () => props.variant ?? field?.variant?.()
	const errorId = createUniqueId()
	const describedBy = () =>
		[props['aria-describedby'], props.error ? errorId : undefined]
			.filter(Boolean)
			.join(' ') || undefined
	const look = () =>
		autocompleteStyle({
			size: autocomplete?.size(),
			variant: variant(),
			loading: loading(),
		})
	const frame = controlFrameStyle()
	const Icon = dynamic(() => props.icon)
	return (
		<div {...look().field()}>
			<ControlFrame
				ref={(el: HTMLElement) => autocomplete?.setAnchor(el)}
				{...look().frame()}
			>
				<Show when={props.icon}>
					<span {...look().iconSlot()}>
						<Icon {...decorative} {...look().icon()} />
						<Spinner
							label={false}
							styles={autocompleteStyleList({ loading: loading() }).spinner}
						/>
					</span>
				</Show>
				<Sdk.AutocompleteInput
					{...rest}
					aria-invalid={props.error ? 'true' : props['aria-invalid']}
					aria-describedby={describedBy()}
					aria-busy={props['aria-busy'] ?? (loading() ? 'true' : undefined)}
					data-frame-control=""
					{...withStyleX(() => look().input(props.styles), props)}
				/>
				<span aria-hidden="true" {...look().keySlot()}>
					<IconArrowDown {...decorative} {...look().downHint()} />
				</span>
				<Show when={!props.icon && loading() && late()}>
					<Spinner
						label={false}
						styles={autocompleteStyleList().trailingSpinner}
					/>
				</Show>
				<Show when={props.clearable}>
					<Sdk.AutocompleteClear
						aria-label={props.clearLabel ?? 'Clear'}
						{...look().clear()}
					>
						<IconX aria-hidden="true" {...look().actionIcon()} />
					</Sdk.AutocompleteClear>
				</Show>
				<FrameTick {...frame.tick()} path={frame.tickPath()} />
				<Show when={props.triggerLabel}>
					<Sdk.AutocompleteTrigger
						aria-label={props.triggerLabel}
						{...look().trigger()}
					>
						<IconChevronDown aria-hidden="true" {...look().chevron()} />
					</Sdk.AutocompleteTrigger>
				</Show>
			</ControlFrame>
			<Show when={props.error}>
				<span id={errorId} {...look().error()}>
					{props.error}
				</span>
			</Show>
		</div>
	)
}

type AutocompleteContentOwn = {
	/** The line shown while nothing matches. Default "No suggestions." */
	emptyText?: string
	/** Pins the list to one density step. */
	size?: SizeName
	/** Styles for the popup element; dynamic recipes work. */
	styles?: StyleArg
}

/**
 * UI SDK's `AutocompleteContent` props verbatim (placement, `anchor` (Glaze
 * default: the box), `sideOffset` (Glaze default 6), `container`,
 * `keepMounted`, `render`, native attributes), plus Glaze's data and style
 * props. `children` are the list's rows (a function of its state, or composed
 * `AutocompleteItem`s); omitted, the visible `items` render as Glaze rows.
 */
export type AutocompleteContentProps = Omit<
	ComponentProps<typeof Sdk.AutocompleteContent>,
	keyof AutocompleteContentOwn
> &
	AutocompleteContentOwn

/**
 * The suggestions: the Select's popup surface, rows in a ScrollArea, one fill
 * gliding under the pointer and the highlighted row.
 */
export function AutocompleteContent(props: AutocompleteContentProps) {
	const rest = omit(
		props,
		'emptyText',
		'size',
		'styles',
		'class',
		'style',
		'children',
		'sideOffset',
		'anchor',
	)
	const autocomplete = useContext(AutocompleteContext)
	const look = () =>
		autocompleteStyle({ size: props.size ?? autocomplete?.size() })
	const scroll = autocompleteStyleList()
	const rows = (state: Sdk.AutocompleteContentState) => {
		const children = props.children
		if (typeof children === 'function') return children(state)
		if (children !== undefined) return children
		return <AutocompleteDataRows items={state.items as Sdk.ListData<string>} />
	}
	return (
		<Sdk.AutocompleteContent
			{...rest}
			anchor={props.anchor ?? autocomplete?.anchor()}
			sideOffset={props.sideOffset ?? 6}
			{...withStyleX(() => look().content(props.styles), props)}
		>
			<ScrollArea styles={scroll.scrollArea}>
				{/* The list owns keyboard focus and scrolls its highlighted row into
				view: its viewport is no tab stop of its own. */}
				<ScrollAreaViewport styles={scroll.scrollViewport} tabindex={-1}>
					<ScrollAreaContent
						styles={scroll.scrollContent}
						ref={motion((element: HTMLElement) =>
							attachFluidHover(element, {
								rows: '[role="option"]',
								follow: 'data-highlighted',
								highlight: look().highlight(),
							}),
						)}
					>
						<Sdk.AutocompleteEmpty {...look().empty()}>
							{props.emptyText ?? 'No suggestions.'}
						</Sdk.AutocompleteEmpty>
						<Sdk.AutocompleteList {...look().list()}>
							{(state: Sdk.AutocompleteContentState) => rows(state)}
						</Sdk.AutocompleteList>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</Sdk.AutocompleteContent>
	)
}

function AutocompleteDataRows(props: { items: Sdk.ListData<string> }) {
	return (
		<For each={props.items}>
			{(item) => {
				if (typeof item === 'string')
					return <AutocompleteItem value={item} label={item} />
				if ('type' in item && item.type === 'separator')
					return <AutocompleteSeparator />
				if ('type' in item && item.type === 'group')
					return (
						<AutocompleteGroup>
							<Show when={item.label}>
								<AutocompleteGroupLabel>{item.label}</AutocompleteGroupLabel>
							</Show>
							<AutocompleteDataRows items={item.items} />
						</AutocompleteGroup>
					)
				const row = item as Sdk.ListItem<string>
				return (
					<AutocompleteItem
						value={row.value}
						label={row.label}
						disabled={row.disabled}
					/>
				)
			}}
		</For>
	)
}

type AutocompleteItemOwn = {
	/** A glyph before the label. */
	icon?: IconComponent
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `AutocompleteItem` props verbatim (`value` (the text it fills in),
 * `label`, `disabled`, `index`, `render`, native attributes), plus Glaze's data
 * props. `children` is withheld: Glaze designs the row (icon, text with match
 * marks).
 */
export type AutocompleteItemProps = Omit<
	ComponentProps<typeof Sdk.AutocompleteItem>,
	keyof AutocompleteItemOwn | 'children'
> &
	AutocompleteItemOwn

/**
 * A suggestion row; the part the text matched is semibold, and ↵ shows at the
 * end of the highlighted row (its slot is kept on every row).
 */
export function AutocompleteItem(props: AutocompleteItemProps) {
	const rest = omit(props, 'icon', 'styles', 'class', 'style')
	const Icon = dynamic(() => props.icon)
	const look = autocompleteStyle()
	return (
		<Sdk.AutocompleteItem
			{...rest}
			{...withStyleX(() => look.item(props.styles), props)}
		>
			<Show when={props.icon}>
				<Sdk.AutocompleteItemIcon {...look.itemIcon()}>
					<Icon {...decorative} {...look.itemIconGlyph()} />
				</Sdk.AutocompleteItemIcon>
			</Show>
			<Sdk.AutocompleteItemText {...look.itemText()}>
				{(state: Sdk.AutocompleteItemTextState) => (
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
			</Sdk.AutocompleteItemText>
			<span aria-hidden="true" {...look.itemKey()}>
				<IconCornerDownLeft {...decorative} {...look.enterHint()} />
			</span>
		</Sdk.AutocompleteItem>
	)
}

type AutocompleteGroupOwn = {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

export type AutocompleteGroupProps = Omit<
	ComponentProps<typeof Sdk.AutocompleteGroup>,
	keyof AutocompleteGroupOwn
> &
	AutocompleteGroupOwn

/** A group of suggestions, named by its `AutocompleteGroupLabel`. */
export function AutocompleteGroup(props: AutocompleteGroupProps) {
	return (
		<Sdk.AutocompleteGroup
			{...omit(props, 'styles')}
			{...withStyleX(() => autocompleteStyle().group(props.styles), props)}
		/>
	)
}

type AutocompleteGroupLabelOwn = {
	/** StyleX overrides for the group label, composed after Glaze's. */
	styles?: StyleArg
}

export type AutocompleteGroupLabelProps = Omit<
	ComponentProps<typeof Sdk.AutocompleteGroupLabel>,
	keyof AutocompleteGroupLabelOwn
> &
	AutocompleteGroupLabelOwn

/** The group's heading (muted caption), which names the group. */
export function AutocompleteGroupLabel(props: AutocompleteGroupLabelProps) {
	return (
		<Sdk.AutocompleteGroupLabel
			{...omit(props, 'styles')}
			{...withStyleX(() => autocompleteStyle().groupLabel(props.styles), props)}
		/>
	)
}

type AutocompleteSeparatorOwn = {
	/** StyleX overrides for the separator, composed after Glaze's. */
	styles?: StyleArg
}

/** UI SDK's `AutocompleteSeparator` props verbatim, without `children`. */
export type AutocompleteSeparatorProps = Omit<
	ComponentProps<typeof Sdk.AutocompleteSeparator>,
	keyof AutocompleteSeparatorOwn | 'children'
> &
	AutocompleteSeparatorOwn

/** A hairline between suggestions or groups, hidden from screen readers. */
export function AutocompleteSeparator(props: AutocompleteSeparatorProps) {
	return (
		<Sdk.AutocompleteSeparator
			{...omit(props, 'styles')}
			{...withStyleX(() => autocompleteStyle().separator(props.styles), props)}
		/>
	)
}
