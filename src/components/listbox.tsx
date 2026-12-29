import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/listbox'
import { For, omit, Show, type ComponentProps } from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { ListboxStyleOptions } from '../stylex/listbox'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { withStyleX } from '../stylex/compose'
import { listboxStyle, listboxStyleList } from '../stylex/listbox'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

// The Fluid listbox on UI SDK's Listbox (docs/ui-sdk-migration/components/
// listbox.md): an always-visible list of options. UI SDK owns the `listbox`
// role, one roving tab stop with real focus on the options, arrows, Home and
// End, typeahead, both keyboard models of several options (`activation`), Shift
// ranges, Ctrl or ⌘ with A, the value and the form input. Glaze adds the look:
// a hairline box, the Select's rows with their tick, the keyboard ring on the
// focused option, and neighbouring chosen rows merged into one block; a long
// list scrolls in Glaze's ScrollArea inside the box. Built from
// public layers only: `primitives/listbox`, `stylex/listbox` and the
// ScrollArea component.

export {
	createListboxController,
	type ListboxController,
	type ListboxItemState,
	type ListboxValueChangeReason,
	type ListData,
	type ListGroup,
	type ListItem,
	type ListSeparator,
} from '@ui-sdk/solid/listbox'

type SizeName = NonNullable<ListboxStyleOptions['size']>

type ListboxOwn = {
	/** Pins the list to one density step; omitted, it follows the size theme. */
	size?: SizeName
	/** A maximum height in pixels: past it, the list scrolls. */
	maxHeight?: number
	/** StyleX overrides for the list, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Listbox` props verbatim (docs: `@ui-sdk/solid`
 * `components/listbox.md`): `value` / `defaultValue` / `onValueChange(value,
 * details)` (`T | null`, or `T[]` with `multiple`), `activation` (`automatic`:
 * the selection follows focus), `deselectable`, `orientation`, `loop`,
 * `keepInView`, `items`, `onHighlight`, `name`, `form`, `required`, `disabled`,
 * `readOnly`, `controller` (`createListboxController()`), object values
 * (`itemToValue`, `isItemEqualToValue`), `render`, and the list's native
 * attributes (name it with `aria-label`, `aria-labelledby` or a Field label).
 * `children` are the rows; omitted, `items` render as Glaze rows.
 */
export type ListboxProps<
	T = string,
	Multiple extends boolean | undefined = false,
> = ComponentProps<typeof Sdk.Listbox<T, Multiple>> & ListboxOwn

/**
 * Fluid Functionalism listbox: options that stay in view, one tab stop, a click
 * or Space to choose (several with `multiple`, Shift for a range).
 */
export function Listbox<
	T = string,
	Multiple extends boolean | undefined = false,
>(props: ListboxProps<T, Multiple>) {
	// Through `Record<string, unknown>`: `omit` on the full union of the value
	// shapes is too complex for the checker.
	const rest = omit(
		props as Record<string, unknown>,
		'size',
		'maxHeight',
		'styles',
		'class',
		'style',
		'children',
	) as ComponentProps<typeof Sdk.Listbox<T, Multiple>>
	const look = () =>
		listboxStyle({ size: props.size, maxHeight: props.maxHeight })
	const scroll = listboxStyleList()
	const rows = (state: Sdk.ListboxState) => {
		const children = props.children
		if (typeof children === 'function') return children(state)
		if (children !== undefined) return children
		return (
			<ListboxDataRows items={(props.items ?? []) as Sdk.ListData<unknown>} />
		)
	}
	return (
		<Sdk.Listbox<T, Multiple>
			{...rest}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			{(state: Sdk.ListboxState) => (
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
							{rows(state)}
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			)}
		</Sdk.Listbox>
	)
}

/** The listbox's `items` as Glaze rows, groups and separators. */
function ListboxDataRows(props: { items: Sdk.ListData<unknown> }) {
	return (
		<For each={props.items}>
			{(item) => {
				if (typeof item === 'string')
					return <ListboxItem value={item} label={item} />
				if ('type' in item && item.type === 'separator')
					return <ListboxSeparator />
				if ('type' in item && item.type === 'group')
					return (
						<ListboxGroup>
							<Show when={item.label}>
								<ListboxGroupLabel>{item.label}</ListboxGroupLabel>
							</Show>
							<ListboxDataRows items={item.items as Sdk.ListData<unknown>} />
						</ListboxGroup>
					)
				const row = item as Sdk.ListItem<unknown>
				return (
					<ListboxItem<unknown>
						value={row.value}
						label={row.label}
						disabled={row.disabled}
					/>
				)
			}}
		</For>
	)
}

type ListboxItemOwn = {
	/** A glyph before the label. */
	icon?: IconComponent
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ListboxItem` props verbatim (`value: T`, `label` (the row's text,
 * and what typing finds; omitted, the value), `disabled`, `index`, `render`,
 * and the row's native attributes and handlers), plus Glaze's data props.
 * `children` is withheld: Glaze designs the row (icon, label, tick). Free-form
 * rows use `@ui-sdk/solid/listbox`.
 */
export type ListboxItemProps<T = string> = Omit<
	ComponentProps<typeof Sdk.ListboxItem<T>>,
	keyof ListboxItemOwn | 'children'
> &
	ListboxItemOwn

/**
 * An option row: muted text that lights when focused or chosen, the soft
 * highlight on the focused row with the keyboard ring, the stronger background
 * on chosen rows, and a tick that draws in.
 */
export function ListboxItem<T = string>(props: ListboxItemProps<T>) {
	const rest = omit(props, 'icon', 'styles', 'class', 'style')
	const Icon = dynamic(() => props.icon)
	const look = listboxStyle()
	return (
		<Sdk.ListboxItem<T>
			{...rest}
			{...withStyleX(() => look.item(props.styles), props)}
		>
			<Show when={props.icon}>
				<Sdk.ListboxItemIcon {...look.itemIcon()}>
					<Icon {...decorative} {...look.itemIconGlyph()} />
				</Sdk.ListboxItemIcon>
			</Show>
			<span {...look.itemText()}>{props.label ?? String(props.value)}</span>
			<Sdk.ListboxItemIndicator keepMounted {...look.itemIndicator()}>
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
			</Sdk.ListboxItemIndicator>
		</Sdk.ListboxItem>
	)
}

type ListboxGroupOwn = {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

export type ListboxGroupProps = Omit<
	ComponentProps<typeof Sdk.ListboxGroup>,
	keyof ListboxGroupOwn
> &
	ListboxGroupOwn

/** A group of rows, named by its `ListboxGroupLabel`. */
export function ListboxGroup(props: ListboxGroupProps) {
	return (
		<Sdk.ListboxGroup
			{...omit(props, 'styles')}
			{...withStyleX(() => listboxStyle().group(props.styles), props)}
		/>
	)
}

type ListboxGroupLabelOwn = {
	/** StyleX overrides for the group label, composed after Glaze's. */
	styles?: StyleArg
}

export type ListboxGroupLabelProps = Omit<
	ComponentProps<typeof Sdk.ListboxGroupLabel>,
	keyof ListboxGroupLabelOwn
> &
	ListboxGroupLabelOwn

/** The group's heading (muted caption), which names the group. */
export function ListboxGroupLabel(props: ListboxGroupLabelProps) {
	return (
		<Sdk.ListboxGroupLabel
			{...omit(props, 'styles')}
			{...withStyleX(() => listboxStyle().groupLabel(props.styles), props)}
		/>
	)
}

type ListboxSeparatorOwn = {
	/** StyleX overrides for the separator, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ListboxSeparator` props verbatim, without `children`: a line has no
 * content.
 */
export type ListboxSeparatorProps = Omit<
	ComponentProps<typeof Sdk.ListboxSeparator>,
	keyof ListboxSeparatorOwn | 'children'
> &
	ListboxSeparatorOwn

/** A hairline between rows or groups, hidden from screen readers. */
export function ListboxSeparator(props: ListboxSeparatorProps) {
	return (
		<Sdk.ListboxSeparator
			{...omit(props, 'styles')}
			{...withStyleX(() => listboxStyle().separator(props.styles), props)}
		/>
	)
}
