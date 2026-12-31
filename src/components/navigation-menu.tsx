import type { StyleXStyles } from '@stylexjs/stylex'

import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/navigation-menu'
import { createMemo, omit, Show, type ComponentProps } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { NavigationMenuStyleOptions } from '../stylex/navigation-menu'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { withStyleX } from '../stylex/compose'
import {
	navigationMenuStyle,
	navigationMenuStyleList,
} from '../stylex/navigation-menu'
import { IconChevronDown } from './icons'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

// NavigationMenu on UI SDK (docs/ui-sdk-migration/components/navigation-menu.md).
// UI SDK owns the disclosure navigation pattern: which panel is open (hover
// with its delays, press, keyboard), focus moving into a panel, closing on
// Escape, outside presses and route changes, the viewport's placement and
// size, and presence. Glaze draws the bar, the pill under the open trigger
// (UI SDK's indicator, rendered by the root), the popup surface and the link
// rows. The bar's hover is one sliding surface (`motion/fluid-hover`); the
// rest of the motion is CSS. Built from public layers only:
// `primitives/navigation-menu`, `stylex/navigation-menu`, `motion/fluid-hover`.

type NavigationMenuOwn = {
	/** Pins the menu to one density step; omitted, it follows the size theme. */
	size?: NavigationMenuStyleOptions['size']
	/** StyleX overrides for the root (the `<nav>`), composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `NavigationMenu` props verbatim (docs: `@ui-sdk/solid`
 * `components/navigation-menu.md`): `value`, `defaultValue`,
 * `onValueChange(value, details)`, `onOpenChangeComplete`, `delay`,
 * `closeDelay`, `openOnHover`, `closeOnSelect`, `orientation`, `container`,
 * `controller`, `render`, `children` (the list and the viewport) and the
 * `<nav>`'s own attributes. Name it with `aria-label`. Glaze renders the
 * indicator after the children. `T` is inferred from `value`, `defaultValue` or
 * `onValueChange`.
 */
export type NavigationMenuProps<T extends string = string> = Omit<
	ComponentProps<typeof Sdk.NavigationMenu<T>>,
	keyof NavigationMenuOwn
> &
	NavigationMenuOwn

/** A navigation bar whose triggers show panels of links. */
export function NavigationMenu<T extends string = string>(
	props: NavigationMenuProps<T>,
) {
	const rest = omit(props, 'size', 'styles', 'class', 'style', 'children')
	const n = () => navigationMenuStyle({ size: props.size })
	return (
		<Sdk.NavigationMenu<T>
			{...rest}
			{...withStyleX(() => n().root(props.styles), props)}
		>
			{(state: Sdk.NavigationMenuState<T>) => {
				const children = props.children
				return (
					<>
						{typeof children === 'function' ? children(state) : children}
						<Sdk.NavigationMenuIndicator {...n().indicator()} />
					</>
				)
			}}
		</Sdk.NavigationMenu>
	)
}

type NavigationMenuListOwn = {
	/** StyleX overrides for the list, composed after Glaze's. */
	styles?: StyleArg
}

/** UI SDK's `NavigationMenuList` props verbatim: the bar's `<ul>`. */
export type NavigationMenuListProps = Omit<
	ComponentProps<typeof Sdk.NavigationMenuList>,
	keyof NavigationMenuListOwn
> &
	NavigationMenuListOwn

/** The bar: a row of items (a column, vertical). */
export function NavigationMenuList(props: NavigationMenuListProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	const n = navigationMenuStyle()
	return (
		<Sdk.NavigationMenuList
			{...rest}
			{...withStyleX(() => n.list(props.styles), props)}
			ref={[
				rest.ref,
				// One hover surface slides between the bar's triggers and links,
				// under the open trigger's indicator; a current link keeps its tint.
				motion((element: HTMLElement) =>
					attachFluidHover(element, {
						rows: barRows,
						axis: 'x',
						highlight: n.highlight(),
						isItemDisabled: (row) =>
							row.getAttribute('aria-current') === 'page',
					}),
				),
			]}
		/>
	)
}

/** The bar's own rows: its triggers and top-level links, not a panel's links. */
const barRows =
	':scope > li > [data-slot="navigation-menu-trigger"], :scope > li > [data-slot="navigation-menu-link"]'

type NavigationMenuItemOwn = {
	/** StyleX overrides for the item, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `NavigationMenuItem` props verbatim (`value`, `children`: a trigger
 * and its content, or a link).
 */
export type NavigationMenuItemProps = Omit<
	ComponentProps<typeof Sdk.NavigationMenuItem>,
	keyof NavigationMenuItemOwn
> &
	NavigationMenuItemOwn

/** One item of the bar. */
export function NavigationMenuItem(props: NavigationMenuItemProps) {
	return (
		<Sdk.NavigationMenuItem
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => navigationMenuStyle().item(props.styles), props)}
		/>
	)
}

type NavigationMenuTriggerOwn = {
	/** The trigger's text; it names the button. */
	label: string
	/**
	 * Marks the trigger when the current page sits inside its section (sets
	 * `aria-current="true"` and `data-current-section`, distinct from
	 * exact-match `aria-current="page"`): foreground ink and a 2px bottom mark
	 * (inline-start edge when vertical).
	 */
	currentSection?: boolean
	/** StyleX overrides for the trigger, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `NavigationMenuTrigger` props verbatim (`disabled`, `render`, the
 * `<button>`'s attributes and handlers). Glaze adds `label` and renders the
 * chevron; `children` is withheld: the trigger's structure is Glaze's.
 */
export type NavigationMenuTriggerProps = Omit<
	ComponentProps<typeof Sdk.NavigationMenuTrigger>,
	keyof NavigationMenuTriggerOwn | 'children'
> &
	NavigationMenuTriggerOwn

/** A trigger: its label and a chevron that turns over while its panel is open. */
export function NavigationMenuTrigger(props: NavigationMenuTriggerProps) {
	const n = navigationMenuStyle()
	return (
		<Sdk.NavigationMenuTrigger
			{...omit(
				props,
				'styles',
				'label',
				'currentSection',
				'aria-current',
				'class',
				'style',
			)}
			aria-current={
				props['aria-current'] ?? (props.currentSection ? 'true' : undefined)
			}
			data-current-section={props.currentSection ? '' : undefined}
			{...withStyleX(() => n.trigger(props.styles), props)}
		>
			{props.label}
			<IconChevronDown aria-hidden="true" {...n.chevron()} />
		</Sdk.NavigationMenuTrigger>
	)
}

type NavigationMenuContentOwn = {
	/** Lays the panel's links out in two columns. */
	columns?: boolean
	/**
	 * StyleX overrides for the panel's body, composed after Glaze's (a
	 * layout of the app's own: width, grid, padding). The panel sizes to the
	 * body: Glaze caps the body at 560px, which a `width` / `maxWidth` here
	 * overrides (the panel itself stops at the window less 32px). The body
	 * scrolls in a ScrollArea inside the panel when the panel is taller than
	 * the room.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `NavigationMenuContent` props verbatim (`keepMounted`,
 * `hiddenUntilFound`, placement props without a viewport, `render`, the
 * `<div>`'s attributes). The panel is the app's region: `children`, usually
 * `NavigationMenuLink`s, laid out in a column (two with `columns`).
 */
export type NavigationMenuContentProps = Omit<
	ComponentProps<typeof Sdk.NavigationMenuContent>,
	keyof NavigationMenuContentOwn
> &
	NavigationMenuContentOwn

/**
 * The panel of an item: in the viewport, or its own popup without one. Its
 * links sit in a body that scrolls in Glaze's ScrollArea when the panel
 * stops at the room below its trigger.
 */
export function NavigationMenuContent(props: NavigationMenuContentProps) {
	const rest = omit(props, 'columns', 'styles', 'class', 'style', 'children')
	const list = () => navigationMenuStyleList({ columns: props.columns })
	return (
		<Sdk.NavigationMenuContent
			{...rest}
			{...withStyleX(() => navigationMenuStyle().content(), props)}
		>
			{(state: Sdk.NavigationMenuContentState) => {
				// Read once: each read of `props.children` builds its JSX again, and
				// the server keeps every build's hydration ids while the client
				// memoizes, so a second read shifts the links' keys.
				const children = props.children
				// A closed panel kept in the page (`keepMounted`, links crawlable in
				// the server HTML) wires no hover until it first opens: hidden, its
				// links have nothing to measure. Latched, so a closing panel keeps
				// its highlight through its exit and a reopen reuses it.
				const opened = createMemo((was?: boolean) => was === true || state.open)
				return (
					<ScrollArea styles={list().scroll}>
						<ScrollAreaViewport styles={list().scrollViewport}>
							<ScrollAreaContent
								styles={[...list().body, props.styles] as StyleXStyles}
								ref={motion(
									(element: HTMLElement) =>
										opened()
											? // One hover surface slides between the panel's links.
												attachFluidHover(element, {
													rows: '[data-slot="navigation-menu-link"]',
													axis: 'xy',
													highlight: navigationMenuStyle().highlight(),
													isItemDisabled: (row) =>
														row.getAttribute('aria-current') === 'page',
												})
											: () => {},
									opened,
								)}
							>
								{typeof children === 'function' ? children(state) : children}
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				)
			}}
		</Sdk.NavigationMenuContent>
	)
}

type NavigationMenuLinkOwn = {
	/** The link's text; it names the link. */
	label: string
	/** A line under the label, muted. */
	description?: string
	/** A leading glyph, in UI SDK's `NavigationMenuLinkIcon`. */
	icon?: IconComponent
	/**
	 * Marks a bar link when the current page sits inside its section without
	 * matching the link's own page (sets `aria-current="true"` and
	 * `data-current-section`, distinct from exact-match `current` /
	 * `aria-current="page"`): foreground ink and a 2px bottom mark (inline-start
	 * edge when vertical). `current` (`aria-current="page"`) wins if both are
	 * set.
	 */
	currentSection?: boolean
	/** StyleX overrides for the link, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `NavigationMenuLink` props verbatim (`current`, `closeOnSelect`,
 * `render` for a router link, and the `<a>`'s attributes, `href` included).
 * Glaze adds the row's data and `styles` (merged after Glaze's); `children` is
 * withheld because the row's structure is Glaze's. For free-form panel items
 * such as a featured card, render `NavigationMenuLink` from
 * `@ui-sdk/solid/navigation-menu` with `navigationMenuStyle().link(...)` inside
 * `NavigationMenuContent` so it keeps `data-slot="navigation-menu-link"`,
 * closes on same-page selection, and joins the panel's sliding hover surface.
 */
export type NavigationMenuLinkProps = Omit<
	ComponentProps<typeof Sdk.NavigationMenuLink>,
	keyof NavigationMenuLinkOwn | 'children'
> &
	NavigationMenuLinkOwn

/** A link row: a glyph, the label and a description. */
export function NavigationMenuLink(props: NavigationMenuLinkProps) {
	const n = navigationMenuStyle()
	const Icon = dynamic(() => props.icon)
	return (
		<Sdk.NavigationMenuLink
			{...omit(
				props,
				'styles',
				'label',
				'description',
				'icon',
				'currentSection',
				'aria-current',
				'class',
				'style',
			)}
			aria-current={
				props['aria-current'] ??
				(props.current ? undefined : props.currentSection ? 'true' : undefined)
			}
			data-current-section={
				props.currentSection && !props.current ? '' : undefined
			}
			{...withStyleX(() => n.link(props.styles), props)}
		>
			<Show when={props.icon}>
				<Sdk.NavigationMenuLinkIcon {...n.linkIcon()}>
					<Icon {...n.glyph()} />
				</Sdk.NavigationMenuLinkIcon>
			</Show>
			<span {...n.linkLabel()}>{props.label}</span>
			<Show when={props.description}>
				<span {...n.linkDescription()}>{props.description}</span>
			</Show>
		</Sdk.NavigationMenuLink>
	)
}

type NavigationMenuViewportOwn = {
	/** StyleX overrides for the viewport, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `NavigationMenuViewport` props verbatim (`side`, `align`,
 * `sideOffset`, `alignOffset`, `collisionPadding`, `anchor`, `container`).
 * Glaze defaults `sideOffset` to 6.
 */
export type NavigationMenuViewportProps = Omit<
	ComponentProps<typeof Sdk.NavigationMenuViewport>,
	keyof NavigationMenuViewportOwn
> &
	NavigationMenuViewportOwn

/** The shared popup the open panel shows in, resizing between panels. */
export function NavigationMenuViewport(props: NavigationMenuViewportProps) {
	return (
		<Sdk.NavigationMenuViewport
			{...omit(props, 'styles', 'class', 'style', 'sideOffset')}
			sideOffset={props.sideOffset ?? 6}
			{...withStyleX(() => navigationMenuStyle().viewport(props.styles), props)}
		/>
	)
}

export { createNavigationMenuController } from '@ui-sdk/solid/navigation-menu'
export type {
	NavigationMenuChangeOptions,
	NavigationMenuController,
	NavigationMenuOrientation,
	NavigationMenuState,
	NavigationMenuValueChangeReason,
} from '@ui-sdk/solid/navigation-menu'
