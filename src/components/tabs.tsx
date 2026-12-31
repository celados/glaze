import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/tabs'
import { createContext, omit, useContext, type ComponentProps } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { TabsStyleOptions, TabsVariant } from '../stylex/tabs'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { chain, withStyleX } from '../stylex/compose'
import { tabsStyle } from '../stylex/tabs'
import { motion } from './motion'

// Fluid Functionalism Tabs on UI SDK's Tabs (docs/ui-sdk-migration/components/tabs.md).
// UI SDK owns the selection, the tablist / tab / tabpanel roles and their
// wiring, the keyboard (arrows, Home and End, activation), panel mounting and
// the selected tab's geometry (`--active-tab-*`). Glaze adds the look: the
// tab row (icon and label), the selected indicator, the hover pill and the
// focus ring, all CSS on UI SDK's attributes. Built from public layers only:
// `primitives/tabs` and `stylex/tabs`.

export {
	createTabsController,
	type TabsChangeOptions,
	type TabsController,
	type TabsDirection,
	type TabsListState,
	type TabsOrientation,
	type TabsPanelState,
	type TabsState,
	type TabsTabState,
	type TabsValueChangeReason,
} from '@ui-sdk/solid/tabs'

export type { TabsVariant } from '../stylex/tabs'

// The root's options, read by the list, tabs and panels it holds.
type TabsLook = {
	options: () => TabsStyleOptions
	activeLabel: () => boolean
}
const TabsLookContext = createContext<TabsLook>({
	options: () => ({}),
	activeLabel: () => false,
})

type TabsOwn = {
	/**
	 * `subtle` (default, FF Tabs): standalone pills with a tinted selection.
	 * `underline` (a Glaze extension): text tabs over a hairline with a sliding
	 * underline, for page- or panel-level navigation. Also sets the default
	 * `activation`: `manual` for `subtle` (FF's tabs select on Enter or Space),
	 * `automatic` for `underline`.
	 */
	variant?: TabsVariant
	/**
	 * `subtle` only: just the selected tab shows its text label; the others show
	 * their icon, and their label still names them. Give every tab an `icon`.
	 */
	activeLabel?: boolean
	/** Pins the tabs to one density step; omitted, they follow the size theme. */
	size?: TabsStyleOptions['size']
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, it follows the
	 * region's brand. See `Color`.
	 */
	color?: TabsStyleOptions['color']
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Tabs` props verbatim (docs: `@ui-sdk/solid` `components/tabs.md`):
 * `value` / `defaultValue` / `onValueChange(value, details)` over the tabs'
 * value type `T`, `orientation`, `activation`, `loop`, `hiddenUntilFound`,
 * `controller` (`createTabsController<T>()`), `render`, and the root `<div>`'s
 * attributes and handlers. Glaze adds its look.
 */
export type TabsProps<T extends string = string> = Omit<
	ComponentProps<typeof Sdk.Tabs<T>>,
	keyof TabsOwn
> &
	TabsOwn

const own = [
	'variant',
	'activeLabel',
	'size',
	'color',
	'highContrast',
	'styles',
] as const

/**
 * Tabs in two looks on UI SDK's Tabs: `subtle` (FF Tabs, the default) and
 * `underline`. The selected tab carries a sliding indicator, a hovered one a
 * pill that previews the next click, and keyboard focus a ring. `activation`
 * defaults per variant (`manual` for `subtle`, `automatic` for `underline`).
 * `T` is inferred from `value`, `defaultValue`, `onValueChange` or
 * `controller`.
 */
export function Tabs<T extends string = string>(props: TabsProps<T>) {
	const rest = omit(props, ...own, 'class', 'style', 'activation')
	const variant = () => props.variant ?? 'subtle'
	const activeLabel = () => variant() === 'subtle' && props.activeLabel === true
	const options = (): TabsStyleOptions => ({
		variant: variant(),
		activeLabel: activeLabel(),
		size: props.size,
		color: props.color,
		highContrast: props.highContrast,
	})
	const look: TabsLook = { options, activeLabel }
	return (
		<TabsLookContext value={look}>
			<Sdk.Tabs<T>
				{...rest}
				activation={
					props.activation ??
					(variant() === 'underline' ? 'automatic' : 'manual')
				}
				{...withStyleX(() => tabsStyle(options()).root(props.styles), props)}
			/>
		</TabsLookContext>
	)
}

type TabsListOwn = {
	/** StyleX overrides for the list, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `TabsList` props verbatim: name it with `aria-label` (or
 * `aria-labelledby`). Its `children` are the tabs; Glaze adds the selected
 * indicator (UI SDK's `TabsIndicator`) after them.
 */
export type TabsListProps = Omit<
	ComponentProps<typeof Sdk.TabsList>,
	keyof TabsListOwn
> &
	TabsListOwn

function forwardRef<T>(ref: unknown, element: T) {
	if (typeof ref === 'function') (ref as (el: T) => void)(element)
	else if (Array.isArray(ref)) {
		for (const item of ref) forwardRef(item, element)
	}
}

const revealFocusedTab = {
	block: 'nearest',
	inline: 'nearest',
	container: 'nearest',
} as const

/** The tablist: a row of tabs (a column, vertical) with the indicator. */
export function TabsList(props: TabsListProps) {
	const look = useContext(TabsLookContext)
	const rest = omit(
		props,
		'styles',
		'class',
		'style',
		'children',
		'ref',
		'onFocusIn',
	)
	const t = () => tabsStyle(look.options())
	return (
		<Sdk.TabsList
			{...rest}
			{...withStyleX(() => t().list(props.styles), props)}
			onFocusIn={chain(props.onFocusIn, (event) => {
				// UI SDK reveals selection. Manual activation can leave keyboard
				// focus on a partially visible tab until Enter (glaze#15).
				const tab = event.target
				const list = event.currentTarget
				if (
					tab instanceof Element &&
					tab.matches('[role="tab"]:focus-visible') &&
					list.scrollWidth > list.clientWidth
				) {
					tab.scrollIntoView(revealFocusedTab)
				}
			})}
			ref={[
				(element: HTMLElement) => forwardRef(props.ref, element),
				motion(
					(element: HTMLElement) =>
						attachFluidHover(element, {
							rows: '[role="tab"]',
							axis: 'x',
							highlight: t().highlight(),
							isItemDisabled: (tab) => tab.hasAttribute('data-selected'),
							isItemBarrier: (tab) => tab.hasAttribute('data-selected'),
						}),
					// The look is sampled at attach: a new variant re-attaches.
					() => look.options().variant,
				),
			]}
		>
			{(state: Sdk.TabsListState) => {
				const children = props.children
				return (
					<>
						{typeof children === 'function' ? children(state) : children}
						<Sdk.TabsIndicator {...t().indicator()} />
					</>
				)
			}}
		</Sdk.TabsList>
	)
}

type TabsTabOwn = {
	/** The tab's text; it names the tab, also while `activeLabel` hides it. */
	label: string
	/**
	 * A leading icon, in UI SDK's `TabsTabIcon` (out of the accessible name):
	 * muted, then foreground with a heavier stroke on hover, focus or selection.
	 */
	icon?: IconComponent
	/** StyleX overrides for the tab, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `TabsTab` props verbatim (`value`, `disabled`, `render`, and the
 * `<button>`'s attributes and handlers, which land on the tab). A tab that
 * navigates renders a link: `render={(props) => <a {...props} href="…" />}`.
 * Glaze adds `label` and `icon`. `children` is withheld: the row's structure is
 * Glaze's; free-form content uses `@ui-sdk/solid/tabs` directly.
 */
export type TabsTabProps = Omit<
	ComponentProps<typeof Sdk.TabsTab>,
	keyof TabsTabOwn | 'children'
> &
	TabsTabOwn

/** A tab: an optional icon and a label that does not reflow when selected. */
export function TabsTab(props: TabsTabProps) {
	const look = useContext(TabsLookContext)
	const rest = omit(props, 'styles', 'label', 'icon', 'class', 'style')
	const collapsed = () => look.activeLabel() && props.icon !== undefined
	const t = () => tabsStyle(look.options())
	const Icon = dynamic(() => props.icon)
	const label = () => (
		<span {...t().label()}>
			<span aria-hidden="true" {...t().labelReserve()}>
				{props.label}
			</span>
			<span {...t().labelText()}>{props.label}</span>
		</span>
	)
	return (
		<Sdk.TabsTab {...rest} {...withStyleX(() => t().tab(props.styles), props)}>
			{props.icon && (
				<Sdk.TabsTabIcon {...t().icon()}>
					<Icon {...t().glyph()} />
				</Sdk.TabsTabIcon>
			)}
			{collapsed() ? (
				<span {...t().collapse()}>
					<span {...t().collapseInner()}>{label()}</span>
				</span>
			) : (
				label()
			)}
		</Sdk.TabsTab>
	)
}

/**
 * UI SDK's `TabsPanel` props verbatim (`value`, `keepMounted`,
 * `hiddenUntilFound`, `render`, the `<div>`'s attributes). The panel is the
 * app's region: `children` (a value or a function of the panel's state).
 */
type TabsPanelOwn = {
	/**
	 * StyleX overrides for the panel, composed after Glaze's (a layout of the
	 * app's own: width, grid, padding).
	 */
	styles?: StyleArg
}

/** UI SDK's `TabsPanel` props verbatim, plus Glaze's `styles`. */
export type TabsPanelProps = Omit<
	ComponentProps<typeof Sdk.TabsPanel>,
	keyof TabsPanelOwn
> &
	TabsPanelOwn

/** The panel of the tab with the same `value`. */
export function TabsPanel(props: TabsPanelProps) {
	return (
		<Sdk.TabsPanel
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => tabsStyle().panel(props.styles), props)}
		/>
	)
}
