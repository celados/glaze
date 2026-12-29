import type { JSX } from '@solidjs/web'

import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/toolbar'
import {
	createContext,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { ToolbarStyleOptions } from '../stylex/toolbar'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { buttonStyleList } from '../stylex/button'
import { withStyleX } from '../stylex/compose'
import { toolbarStyle } from '../stylex/toolbar'
import { KeyCaps } from './kbd'
import { motion } from './motion'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

// Toolbar on UI SDK's Toolbar (docs/ui-sdk-migration/components/toolbar.md).
// UI SDK owns the `toolbar` role and its orientation, the one tab stop with
// arrow keys between items (into toggle groups, past fields), disabled items
// that stay reachable with `aria-disabled`, and the controller. Glaze draws
// FF's ghost buttons in a row, the hairline between sets and an optional
// raised bar. Built from public layers only: `primitives/toolbar` and
// `stylex/toolbar`. Glaze's `Toggle` and `ToggleGroup` join it as they are; a
// menu trigger joins through `ToolbarButton`'s `render`.
//
// FF's design (registry/default/toolbar.tsx, craft.md#toolbar at 80c6f1f): one
// fluid hover fill glides along the toolbar (the buttons' and toggles' own
// hover fills step aside; a pressed toggle takes no hover), a glyph-only button
// names itself with its `tooltip`, every tooltip opens on one side, and the
// toolbar is framed by a hairline (`variant="outline"`, the default) or not.

// The items the fluid hover lights: UI SDK's buttons and links, the toggles
// and segmented items that join the toolbar as they are, and a button rendered
// as another component's trigger (its `tooltip`, a menu), which takes that
// part's slot.
const ITEMS = [
	'toolbar-button',
	'toolbar-link',
	'toggle',
	'segmented-control-item',
	'tooltip-trigger',
	'menu-trigger',
]
	.map((slot) => `[data-slot="${slot}"]`)
	.join(', ')

// A pressed toggle (or a checked segment) shows its own fill: the toolbar's
// hides over it, and the next item lit fades in fresh.
const isPressed = (item: HTMLElement) =>
	item.getAttribute('aria-pressed') === 'true' ||
	item.getAttribute('aria-checked') === 'true'

type TooltipSide = 'top' | 'right' | 'bottom' | 'left'

// The side every tooltip in the toolbar opens on (a look option, not state).
const ToolbarLookContext = createContext<{ tooltipSide: () => TooltipSide }>({
	tooltipSide: () => 'top',
})

export {
	createToolbarController,
	type ToolbarButtonState,
	type ToolbarController,
	type ToolbarGroupState,
	type ToolbarInputState,
	type ToolbarLinkState,
	type ToolbarOrientation,
	type ToolbarSeparatorState,
	type ToolbarState,
} from '@ui-sdk/solid/toolbar'

type Styled = {
	/**
	 * StyleX overrides for the part, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

type ToolbarOwn = Styled & {
	/** Pins every item to one density step; omitted, the size theme applies. */
	size?: ToolbarStyleOptions['size']
	/**
	 * `'outline'` (default) frames the items 4px in with a hairline, its
	 * corners the items' plus 5px (a capsule stays a capsule); `'ghost'` draws
	 * nothing, for a toolbar that sits inside another surface.
	 */
	variant?: ToolbarStyleOptions['variant']
	/**
	 * Raises the toolbar on the card surface (shadow, corner, padding) instead
	 * of the variant's frame.
	 */
	surface?: boolean
	/**
	 * The side every item's tooltip opens on, so the bubble never crosses the
	 * buttons: `top` by default, `right` for `orientation="vertical"`.
	 */
	tooltipSide?: TooltipSide
}

/**
 * UI SDK's `Toolbar` props verbatim (docs: `@ui-sdk/solid`
 * `components/toolbar.md`): `orientation`, `loop`, `disabled`, `controller`
 * (`createToolbarController()`), `render`, `children` (the items) and the
 * `<div>`'s attributes and handlers. Name it with `aria-label`.
 */
export type ToolbarProps = Omit<
	ComponentProps<typeof Sdk.Toolbar>,
	keyof ToolbarOwn
> &
	ToolbarOwn

/**
 * A row of controls with one tab stop: Tab enters on the item focused last, the
 * arrow keys move between items (Up and Down with `orientation="vertical"`),
 * Home and End go to the ends. One hover fill glides between the items.
 */
export function Toolbar(props: ToolbarProps) {
	const rest = omit(
		props,
		'size',
		'variant',
		'surface',
		'tooltipSide',
		'styles',
		'class',
		'style',
		'ref',
	)
	const vertical = () => props.orientation === 'vertical'
	return (
		<ToolbarLookContext
			value={{
				tooltipSide: () => props.tooltipSide ?? (vertical() ? 'right' : 'top'),
			}}
		>
			<Sdk.Toolbar
				{...rest}
				ref={[
					props.ref,
					motion(
						(element: HTMLElement) =>
							attachFluidHover(element, {
								rows: ITEMS,
								axis: vertical() ? 'y' : 'x',
								isItemDisabled: isPressed,
								highlight: toolbarStyle().highlight(),
							}),
						vertical,
					),
				]}
				{...withStyleX(
					() =>
						toolbarStyle({
							size: props.size,
							variant: props.variant,
							surface: props.surface,
						}).root(props.styles),
					props,
				)}
			/>
		</ToolbarLookContext>
	)
}

type ItemOwn = Styled & {
	/**
	 * The visible label; it names the item. Omit it for a glyph-only button and
	 * name it with `aria-label`.
	 */
	label?: string
	/** A leading glyph (decorative: out of the accessible name). */
	icon?: IconComponent
}

/** The glyph and the label of an item, inside its part. */
function ItemContent(props: {
	icon?: IconComponent
	label?: string
	trailingIcon?: IconComponent
}) {
	const look = toolbarStyle()
	const Icon = dynamic(() => props.icon)
	const Trailing = dynamic(() => props.trailingIcon)
	return (
		<>
			<Show when={props.icon}>
				<Icon aria-hidden="true" {...look.icon()} />
			</Show>
			<Show when={props.label !== undefined}>
				<span {...look.label()}>{props.label}</span>
			</Show>
			<Show when={props.label !== undefined && props.trailingIcon}>
				<Trailing aria-hidden="true" {...look.icon()} />
			</Show>
		</>
	)
}

const itemLook = (
	props: ItemOwn & { trailingIcon?: IconComponent; shortcut?: string },
) =>
	toolbarStyle({
		iconOnly: props.label === undefined,
		leadingIcon: props.icon !== undefined && props.label !== undefined,
		// The caps sit as close to the edge as a glyph (Button's rule).
		trailingIcon:
			props.label !== undefined &&
			(props.trailingIcon !== undefined || props.shortcut !== undefined),
	}).button(props.styles)

type ButtonOwn = ItemOwn & {
	/**
	 * A trailing glyph (decorative), such as the chevron of a menu trigger.
	 * Ignored without a `label`.
	 */
	trailingIcon?: IconComponent
	/**
	 * A tooltip on the button. On a glyph-only button (no `label`) it is the
	 * button's name as well (UI SDK's `type="label"`, from the server HTML on),
	 * so `aria-label` is not needed; on a labelled one it describes. It opens
	 * on the toolbar's `tooltipSide`.
	 */
	tooltip?: string
	/**
	 * A keystroke in UI SDK's syntax (`"mod+b"`), shown only: bind the keys
	 * yourself (`useShortcut`). Key caps in the tooltip on a glyph-only button
	 * (with `aria-keyshortcuts` on the button), at the button's end on a
	 * labelled one.
	 */
	shortcut?: string
}

/**
 * UI SDK's `ToolbarButton` props verbatim (`disabled`, `focusableWhenDisabled`,
 * `render`, the `<button>`'s attributes and handlers), plus Glaze's data props.
 * `children` is withheld: Glaze designs the button (glyph, label, shortcut). A
 * menu or select trigger joins through `render` (`render={(props) =>
 * <MenuTrigger {...props} />}`), which receives the button's props with its
 * content.
 */
export type ToolbarButtonProps = Omit<
	ComponentProps<typeof Sdk.ToolbarButton>,
	keyof ButtonOwn | 'children'
> &
	ButtonOwn

/**
 * A ghost button in the toolbar: muted at rest, lit by the toolbar's hover
 * fill, a square glyph button without a label. Disabled, it stays reachable and
 * dimmed and ignores presses (a tooltip on it still opens).
 */
export function ToolbarButton(props: ToolbarButtonProps) {
	const look = useContext(ToolbarLookContext)
	const rest = omit(
		props,
		'label',
		'icon',
		'trailingIcon',
		'tooltip',
		'shortcut',
		'styles',
		'class',
		'style',
		'render',
	)
	const iconOnly = () => props.label === undefined
	const button = (render: ToolbarButtonProps['render']) => (
		<Sdk.ToolbarButton
			{...rest}
			render={render}
			{...withStyleX(() => itemLook(props), props)}
		>
			<ItemContent
				icon={props.icon}
				label={props.label}
				trailingIcon={props.trailingIcon}
			/>
			<Show when={!iconOnly() && props.shortcut}>
				{(keys) => (
					<KeyCaps
						keys={keys()}
						aria-hidden="true"
						capStyles={buttonStyleList({ variant: 'ghost' }).shortcutCap}
					/>
				)}
			</Show>
		</Sdk.ToolbarButton>
	)
	return (
		<Show when={props.tooltip} fallback={button(props.render)}>
			{(text) => (
				<Tooltip
					shortcut={iconOnly() ? props.shortcut : undefined}
					type={iconOnly() && !props['aria-label'] ? 'label' : undefined}
				>
					{button((attrs: JSX.HTMLAttributes<HTMLElement>, state) => (
						<TooltipTrigger
							{...(attrs as ComponentProps<typeof TooltipTrigger>)}
							render={
								props.render
									? (inner: JSX.HTMLAttributes<HTMLElement>) =>
											props.render!(inner as never, state)
									: undefined
							}
						/>
					))}
					{/* FF's tooltip offset (8px): the bubble clears the toolbar's frame. */}
					<TooltipContent side={look.tooltipSide()} sideOffset={8}>
						{text()}
					</TooltipContent>
				</Tooltip>
			)}
		</Show>
	)
}

/**
 * UI SDK's `ToolbarLink` props verbatim (`href` and the `<a>`'s attributes and
 * handlers, `render`), plus Glaze's data props. `children` is withheld: Glaze
 * designs the link as the toolbar's buttons.
 */
export type ToolbarLinkProps = Omit<
	ComponentProps<typeof Sdk.ToolbarLink>,
	keyof ItemOwn | 'children'
> &
	ItemOwn

/** A link that looks like the toolbar's buttons; Enter follows it. */
export function ToolbarLink(props: ToolbarLinkProps) {
	return (
		<Sdk.ToolbarLink
			{...omit(props, 'label', 'icon', 'styles', 'class', 'style')}
			{...withStyleX(() => itemLook(props), props)}
		>
			<ItemContent icon={props.icon} label={props.label} />
		</Sdk.ToolbarLink>
	)
}

/**
 * UI SDK's `ToolbarInput` props verbatim (`disabled`, `focusableWhenDisabled`,
 * `render`, the `<input>`'s attributes and handlers). Name it with
 * `aria-label`.
 */
export type ToolbarInputProps = Omit<
	ComponentProps<typeof Sdk.ToolbarInput>,
	keyof Styled
> &
	Styled

/**
 * A text field in the toolbar, in Glaze's input look at the buttons' height. It
 * keeps Home, End and the arrows for its caret until the caret is at an end.
 */
export function ToolbarInput(props: ToolbarInputProps) {
	return (
		<Sdk.ToolbarInput
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => toolbarStyle().input(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `ToolbarGroup` props verbatim (`disabled`, `render`, `children`, the
 * `<div>`'s attributes). Name it with `aria-label`.
 */
export type ToolbarGroupProps = Omit<
	ComponentProps<typeof Sdk.ToolbarGroup>,
	keyof Styled
> &
	Styled

/** A named set of items, laid out as the toolbar is; `disabled` disables them. */
export function ToolbarGroup(props: ToolbarGroupProps) {
	return (
		<Sdk.ToolbarGroup
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => toolbarStyle().group(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `ToolbarSeparator` props verbatim but `children`: a line has no
 * content.
 */
export type ToolbarSeparatorProps = Omit<
	ComponentProps<typeof Sdk.ToolbarSeparator>,
	keyof Styled | 'children'
> &
	Styled

/** The hairline between sets of items, across the toolbar. */
export function ToolbarSeparator(props: ToolbarSeparatorProps) {
	return (
		<Sdk.ToolbarSeparator
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => toolbarStyle().separator(props.styles), props)}
		/>
	)
}
