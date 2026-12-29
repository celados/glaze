import type { IconComponent } from '@celados/glaze/primitives/icon'
import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import { fluidHoverHighlight } from '@celados/glaze/stylex/fluid-hover'
import { skeleton } from '@celados/glaze/stylex/skeleton'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Collapsible, CollapsiblePanel } from '@ui-sdk/solid/collapsible'
import {
	createMemo,
	children as resolveChildren,
	createContext,
	createEffect,
	createSignal,
	createUniqueId,
	omit,
	onSettled,
	Show,
	useContext,
} from 'solid-js'

import { joinClass, SidebarTip, useIconRail, type RenderProp } from './core'
import {
	itemMarker,
	menuActionMarker,
	menuButtonMarker,
	subItemMarker,
} from './markers.stylex'
import { sidebarMenuStyles as s } from './menu-styles'
import { attachFluidSidebarMenu, type FluidSidebarMenu } from './menu.motion'
import { chainTrigger, live } from './render-slot'

// ─── Menu scope ──────────────────────────────────────────────────────────────
//
// One scope per SidebarMenu tree: a single fluid-hover system plus the
// traveling overlays (hover background, active background(s), focus ring) that
// glide between every visible row, sub-menu rows included
// (src/motion/fluid/sidebar-menu.ts). The binding only renders rows; the
// controller reads them from the DOM and reports which row is lit.

type MenuScope = {
	/** The row (<li>) under the highlight. */
	hovered: () => HTMLElement | null
	/**
	 * Every visible active row, in DOM order: a parent section marker and the
	 * current row inside its sub-tree can be active at once.
	 */
	activeRows: () => HTMLElement[]
	refresh: () => void
	/** Draw the keyboard focus ring on the rows. */
	focusRing: () => boolean
}
const MenuScopeContext = createContext<MenuScope | null>(null)

type ItemState = {
	row: () => HTMLElement | undefined
	isHovered: () => boolean
	isActiveRow: () => boolean
	/** True inside SidebarMenuSubItem: actions centre on the shorter row. */
	isSubRow: boolean
	/** Trailing controls on this row, registered by the action / badge parts. */
	actionCount: () => number
	actionsShowOnHover: () => boolean
	hasBadge: () => boolean
	addAction: (showOnHover: boolean) => () => void
	setHasBadge: (hasBadge: boolean) => void
	/** The menu draws the keyboard ring on its rows. */
	focusRing: () => boolean
}
const MenuItemContext = createContext<ItemState | null>(null)

/**
 * Set inside a SidebarMenuActions cluster, where each action flows in the
 * wrapper's row instead of positioning itself.
 */
const MenuActionsClusterContext = createContext<{
	showOnHover: () => boolean
} | null>(null)

// ─── SidebarMenu ─────────────────────────────────────────────────────────────

// Native attributes land on the menu's <ul>.
type SidebarMenuOwn = {
	/** Pins the menu's rows to one step of the density ladder. */
	size?: 'default' | 'compact'
	/**
	 * Draw the traveling keyboard focus ring. Off, keyboard focus moves the hover
	 * background only.
	 *
	 * @default true
	 */
	focusRing?: boolean
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}
export type SidebarMenuProps = Omit<
	JSX.HTMLAttributes<HTMLUListElement>,
	keyof SidebarMenuOwn | 'ref'
> &
	SidebarMenuOwn

export function SidebarMenu(props: SidebarMenuProps) {
	const native = omit(props, 'size', 'focusRing', 'class', 'styles', 'children')
	const [hovered, setHovered] = createSignal<HTMLElement | null>(null)
	const [activeRows, setActiveRows] = createSignal<HTMLElement[]>([])
	const focusRing = createMemo(() => props.focusRing ?? true)
	let controller: FluidSidebarMenu | undefined
	const attach = motion((menu: HTMLElement) => {
		controller = attachFluidSidebarMenu(menu, {
			highlight: fluidHoverHighlight(s.highlight),
			onHoverRow: (row) => setHovered(() => row),
			onActiveRows: (rows) => setActiveRows(rows),
		})
		return () => {
			controller?.destroy()
			controller = undefined
		}
	})
	const attrs = () =>
		stylex.attrs(props.size && sizes[props.size], s.menu, props.styles)
	return (
		<MenuScopeContext
			value={{
				hovered,
				activeRows,
				refresh: () => controller?.refreshVisibility(),
				focusRing,
			}}
		>
			<ul
				{...native}
				ref={attach}
				data-sidebar="menu"
				{...attrs()}
				class={joinClass(attrs().class, props.class)}
			>
				{props.children}
			</ul>
		</MenuScopeContext>
	)
}

// ─── SidebarMenuItem / SidebarMenuSubItem ────────────────────────────────────

function createItemState(isSubRow: boolean) {
	const scope = useContext(MenuScopeContext)
	const [row, setRow] = createSignal<HTMLElement | undefined>(undefined)
	// Released in teardown (ownedWrite): see "Teardown writes" in docs/architecture.md.
	const [actions, setActions] = createSignal<boolean[]>([], {
		ownedWrite: true,
	})
	const [badge, setBadge] = createSignal(false, { ownedWrite: true })
	const state: ItemState = {
		row,
		isHovered: () => {
			const current = row()
			return current !== undefined && scope?.hovered() === current
		},
		isActiveRow: () => {
			const current = row()
			return (
				current !== undefined &&
				(scope?.activeRows().includes(current) ?? false)
			)
		},
		isSubRow,
		actionCount: () => actions().length,
		// Hover-revealed actions claim no width at rest: the label owns the row.
		actionsShowOnHover: () => actions().length > 0 && actions().every(Boolean),
		hasBadge: badge,
		addAction: (showOnHover) => {
			setActions((list) => [...list, showOnHover])
			return () => setActions((list) => list.slice(0, -1))
		},
		setHasBadge: (next) => setBadge(next),
		focusRing: () => scope?.focusRing() ?? true,
	}
	return { state, setRow }
}

export type SidebarMenuItemProps = Omit<
	JSX.LiHTMLAttributes<HTMLLIElement>,
	'class' | 'children' | 'ref'
> & {
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}

export function SidebarMenuItem(props: SidebarMenuItemProps) {
	const { state, setRow } = createItemState(false)
	const native = omit(props, 'class', 'styles', 'children')
	const attrs = () => stylex.attrs(itemMarker, s.item, s.itemRow, props.styles)
	return (
		<MenuItemContext value={state}>
			<li
				{...native}
				ref={(element: HTMLElement) => setRow(() => element)}
				data-sidebar="menu-item"
				{...attrs()}
				class={joinClass(attrs().class, props.class)}
			>
				{props.children}
			</li>
		</MenuItemContext>
	)
}

export function SidebarMenuSubItem(props: SidebarMenuItemProps) {
	const { state, setRow } = createItemState(true)
	const native = omit(props, 'class', 'styles', 'children')
	const attrs = () =>
		stylex.attrs(subItemMarker, s.item, s.subItemRow, props.styles)
	return (
		<MenuItemContext value={state}>
			<li
				{...native}
				ref={(element: HTMLElement) => setRow(() => element)}
				data-sidebar="menu-sub-item"
				{...attrs()}
				class={joinClass(attrs().class, props.class)}
			>
				{props.children}
			</li>
		</MenuItemContext>
	)
}

// ─── Row label (ghost-span weight animation) ─────────────────────────────────

/**
 * Splits leading string children out as the label so it can get the ghost-span
 * weight treatment; remaining element children (dots, trailing icons) render as
 * flex siblings after it, outside the text-box-trimmed span, which would clip
 * an inline SVG, and where `margin-left: auto` can push a trailing control to
 * the row's end.
 */
function splitLabel(children: unknown) {
	const nodes = ([] as unknown[]).concat(children ?? []).flat(Infinity)
	const text: string[] = []
	let index = 0
	while (
		index < nodes.length &&
		(typeof nodes[index] === 'string' || typeof nodes[index] === 'number')
	) {
		text.push(String(nodes[index]))
		index++
	}
	return { label: text.join(''), rest: nodes.slice(index) as JSX.Element[] }
}

export function MenuRowLabel(props: {
	content: JSX.Element
	lit: boolean
	emphasized: boolean
	/** The icon rail's row: the label keeps naming the row but takes no paint. */
	railed?: boolean
	/** StyleX overrides on the visible label, composed last. */
	styles?: stylex.StyleXStyles
}) {
	const resolved = resolveChildren(() => props.content)
	const parts = () => splitLabel(resolved())
	const view = {
		get railed() {
			return props.railed ?? false
		},
	}
	return (
		<Show
			when={parts().label}
			fallback={
				<span
					{...stylex.attrs(
						s.plainLabel,
						props.lit && s.plainLabelLit,
						view.railed && s.labelRail,
						props.styles,
					)}
				>
					{/* The resolved nodes, never a second read of `content`. */}
					{resolved()}
				</span>
			}
		>
			<span {...stylex.attrs(s.labelBox, view.railed && s.labelRail)}>
				{/* Ghost: reserves width at the heaviest weight, hidden from AT. */}
				<span aria-hidden="true" {...stylex.attrs(s.labelCell, s.ghost)}>
					{parts().label}
				</span>
				{/* Visible: animates between weights in the same cell. */}
				<span
					{...stylex.attrs(
						s.labelCell,
						s.visible,
						props.lit && s.visibleLit,
						props.emphasized && s.visibleBold,
						props.styles,
					)}
				>
					{parts().label}
				</span>
			</span>
			{parts().rest}
		</Show>
	)
}

// ─── Trailing-gutter math ────────────────────────────────────────────────────
//
// The label reserves exactly the trailing run it has to clear, plus one gap: the
// same rule the section header's label follows, so a row's chevron and a section
// header's chevron each sit one 4px gap from their action run. A run is: the
// badge's 24px slot (rightmost when present), the action cluster (24px apiece,
// 4px between), and a gap where both appear.
const ROW_BASE_PAD = 8
const ROW_SLOT = 24
const ROW_GAP = 4
/**
 * Where the run's rightmost element sits, measured from the row's right edge: a
 * badge at right-2, an action cluster at right-1.5 (its wider box puts both on
 * the same centre line).
 */
const ROW_BADGE_INSET = 8
const ROW_ACTION_INSET = 6

function rowGutter(actionCount: number, hasBadge: boolean) {
	if (!actionCount && !hasBadge) return ROW_BASE_PAD
	const actionsWidth = actionCount
		? actionCount * ROW_SLOT + (actionCount - 1) * ROW_GAP
		: 0
	const runWidth =
		(hasBadge ? ROW_SLOT : 0) +
		actionsWidth +
		(hasBadge && actionCount ? ROW_GAP : 0)
	const inset = hasBadge ? ROW_BADGE_INSET : ROW_ACTION_INSET
	return inset + runWidth + ROW_GAP
}

function gutterVars(item: ItemState | null) {
	const hover = rowGutter(item?.actionCount() ?? 0, item?.hasBadge() ?? false)
	const rest = item?.actionsShowOnHover()
		? rowGutter(0, item?.hasBadge() ?? false)
		: hover
	return `--row-gutter:${rest}px;--row-gutter-hover:${hover}px;`
}

/**
 * The row's leading glyph. One element for the row's lifetime: its color and
 * stroke width transition when the row lights, which a re-created element would
 * skip.
 */
export function RowGlyph(props: { icon: IconComponent; lit: boolean }) {
	const Icon = dynamic(() => props.icon)
	// Plain props, read where the icon renders them: a spread of a fresh
	// `stylex.attrs()` object re-ran for every row whenever any row lit.
	return (
		<Icon
			strokeWidth={props.lit ? 2 : 1.5}
			class={props.lit ? glyphLit : glyphRest}
		/>
	)
}

/**
 * A row's `icon`: a component draws as a glyph; an element renders as given (an
 * avatar or tile), which carries its own size and color.
 */
function RowIcon(props: { icon: IconComponent | JSX.Element; lit: boolean }) {
	return (
		<Show
			when={typeof props.icon === 'function'}
			fallback={props.icon as JSX.Element}
		>
			<RowGlyph icon={props.icon as IconComponent} lit={props.lit} />
		</Show>
	)
}
const glyphRest = stylex.attrs(s.icon).class
const glyphLit = stylex.attrs(s.icon, s.iconLit).class

// ─── SidebarMenuButton ───────────────────────────────────────────────────────

/** A row's size, and the second line only the 48px `lg` row has room for. */
type SidebarMenuButtonSize =
	| {
			size: 'lg'
			/**
			 * A second, muted line under `label` at the caption role: a workspace's
			 * plan, an account's email. Only on `size="lg"` rows (the 32px and 28px
			 * rows have no room for two lines). Both lines truncate. It is the row's
			 * accessible description (`aria-describedby`), not part of its name, and
			 * the icon rail hides it: the rail tooltip stays the `label`.
			 */
			description?: string
	  }
	| { size?: 'default' | 'sm'; description?: undefined }

export type SidebarMenuButtonProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'children' | 'class' | 'style'
> & {
	isActive?: boolean
	variant?: 'default' | 'outline'
	/**
	 * The row's text. It is the row's accessible name and, in a shell that
	 * collapses to the icon rail, the rail tooltip.
	 */
	label: string
	/**
	 * The leading glyph: an icon component (drawn at the row's stroke weight), or
	 * an element drawn as given (an avatar or a tile for workspace, account and
	 * project rows).
	 */
	icon?: IconComponent | JSX.Element
	/**
	 * A node at the row's trailing edge (a disclosure chevron, key caps), muted
	 * and pushed to the end. Counts belong to `SidebarMenuBadge`, controls to
	 * `SidebarMenuAction`.
	 */
	trailing?: JSX.Element
	/**
	 * Semantic thread state for status-dot navigation. Drives the dot visuals
	 * (`active`/`unread` → filled, `idle` → ring), stamps `data-status` on the
	 * button, appends visually-hidden "unread" text for screen readers, and
	 * `"active"` implies `isActive`.
	 */
	status?: 'active' | 'unread' | 'idle'
	/**
	 * Visual-only dot in the icon column: the escape hatch when the semantic
	 * `status` vocabulary does not fit. Overrides the dot derived from `status`.
	 * Ignored when `icon` is set.
	 */
	dot?: 'filled' | 'ring'
	/**
	 * Function-form composition: receives the button's props, returns the
	 * element.
	 */
	render?: RenderProp
	class?: string
	styles?: stylex.StyleXStyles
	/**
	 * StyleX overrides on the label, composed after the row's state: an
	 * identity row (the workspace switcher, the signed-in user) reads in the
	 * foreground at rest, as FF's header and footer blocks write theirs.
	 */
	labelStyles?: stylex.StyleXStyles
} & SidebarMenuButtonSize

export function SidebarMenuButton(props: SidebarMenuButtonProps) {
	const item = useContext(MenuItemContext)
	const rail = useIconRail()
	const rest = omit(
		props,
		'isActive',
		'size',
		'variant',
		'label',
		'description',
		'icon',
		'trailing',
		'status',
		'dot',
		'render',
		'class',
		'styles',
		'labelStyles',
	)
	// status="active" implies the row-active treatment.
	const effectiveActive = () => props.isActive || props.status === 'active'
	const dot = () =>
		props.dot ??
		(props.status ? (props.status === 'idle' ? 'ring' : 'filled') : undefined)
	const lit = () => effectiveActive() || (item?.isHovered() ?? false)
	// Members, not same-scope arrows: StyleX inlines the latter at build time.
	const view = {
		get lit() {
			return lit()
		},
		get dotFilled() {
			return dot() === 'filled'
		},
		get railed() {
			return rail.collapsed
		},
	}
	const attrs = () =>
		stylex.attrs(
			menuButtonMarker,
			s.button,
			props.size === 'sm' && s.buttonSm,
			props.size === 'lg' && s.buttonLg,
			props.variant === 'outline' && s.buttonOutline,
			view.railed && s.buttonRail,
			effectiveActive() && s.buttonActive,
			(item?.focusRing() ?? true) && s.buttonRing,
			props.styles,
		)
	const descriptionId = createUniqueId()
	// The description joins any the app gives; the key is left out without one,
	// so the rail tooltip's own `aria-describedby` survives.
	const describedBy = () =>
		props.description
			? [rest['aria-describedby'], descriptionId].filter(Boolean).join(' ')
			: undefined
	const label = () => (
		<MenuRowLabel
			content={props.label}
			lit={lit()}
			emphasized={!!effectiveActive()}
			railed={rail.collapsed}
			styles={props.labelStyles}
		/>
	)
	const inner = () => (
		<>
			{/* `icon` is read once: a JSX prop builds its nodes on every read, and a
			    second read would claim other hydration keys than the server's. */}
			<Show
				when={props.icon}
				fallback={
					<Show when={dot()}>
						<span {...stylex.attrs(s.dotBox)}>
							<span
								{...stylex.attrs(
									s.dot,
									view.dotFilled
										? view.lit
											? s.dotFilledLit
											: s.dotFilled
										: view.lit
											? s.dotRingLit
											: s.dotRing,
								)}
							/>
						</span>
					</Show>
				}
			>
				{(icon) => <RowIcon icon={icon()} lit={lit()} />}
			</Show>
			<Show when={props.description} fallback={label()}>
				{(description) => (
					<span {...stylex.attrs(s.textStack)}>
						{label()}
						{/* Hidden from the name, read as the description through the
						    button's aria-describedby. */}
						<span
							id={descriptionId}
							aria-hidden="true"
							{...stylex.attrs(
								s.description,
								view.lit && s.descriptionLit,
								view.railed && s.labelRail,
							)}
						>
							{description()}
						</span>
					</span>
				)}
			</Show>
			<Show when={props.trailing}>
				{(trailing) => <span {...stylex.attrs(s.trailing)}>{trailing()}</span>}
			</Show>
			<Show when={props.status === 'unread'}>
				<span {...stylex.attrs(s.srOnly)}>, unread</span>
			</Show>
		</>
	)
	const elementProps = () => ({
		...rest,
		'data-sidebar': 'menu-button',
		'data-size': props.size ?? 'default',
		'data-active': effectiveActive() ? 'true' : undefined,
		'data-status': props.status,
		'aria-current': effectiveActive() ? ('page' as const) : undefined,
		...(describedBy() && { 'aria-describedby': describedBy() }),
		// The menu scope owns the roving tab stops.
		tabindex: -1,
		...attrs(),
		class: joinClass(attrs().class, props.class),
		style: `${gutterVars(item)}${attrs().style ?? ''}`,
	})
	// `trigger`: the icon rail tooltip's trigger props. They go first, so the
	// row's own attributes win (zag finds its trigger by a data attribute, not
	// the id), and `chained` last, joining both sides' handlers and refs. Merged
	// lazily: the tooltip's open state updates attributes instead of re-creating
	// the row.
	const element = (
		trigger: Record<string, unknown> = {},
		chained: Record<string, unknown> = {},
	) => (
		<Show
			when={props.render}
			fallback={
				<button type="button" {...trigger} {...elementProps()} {...chained}>
					{inner()}
				</button>
			}
		>
			{(render) =>
				live(render, trigger, elementProps, chained, { children: inner() })
			}
		</Show>
	)
	// Inside a shell that collapses to the icon rail, the row carries its label
	// as a tooltip: closed while the sidebar is expanded, on hover and focus
	// while it is a rail. The tooltip text is the row's `label`, never its
	// `description`.
	const tooltipLabel = () => props.label
	return (
		<Show when={rail.enabled} fallback={element()}>
			<SidebarTip
				side={rail.side === 'left' ? 'right' : 'left'}
				// Clear of the rail: the group's 8px gutter, then the usual 8px gap.
				sideOffset={16}
				forceOpen={rail.collapsed && tooltipLabel() ? undefined : false}
				content={tooltipLabel()}
				render={(trigger) => element(trigger, chainTrigger(trigger, rest))}
			/>
		</Show>
	)
}

// ─── SidebarMenuAction ───────────────────────────────────────────────────────

export type SidebarMenuActionProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'children' | 'class' | 'style'
> & {
	showOnHover?: boolean
	/** Glyph of the action. */
	icon?: IconComponent
	render?: RenderProp
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}

export function SidebarMenuAction(props: SidebarMenuActionProps) {
	const item = useContext(MenuItemContext)
	const cluster = useContext(MenuActionsClusterContext)
	const rest = omit(
		props,
		'showOnHover',
		'icon',
		'render',
		'class',
		'styles',
		'children',
		'onClick',
	)
	// A lone action registers its own slot; inside a cluster the action joins the
	// cluster's count and inherits its reveal.
	const showOnHover = () => cluster?.showOnHover() ?? props.showOnHover ?? false
	createEffect(showOnHover, (show) => {
		return item?.addAction(show)
	})
	const rail = useIconRail()
	const view = {
		get reveal() {
			return showOnHover()
		},
		get sub() {
			return item?.isSubRow ?? false
		},
		get railed() {
			return rail.collapsed
		},
	}
	const attrs = () =>
		stylex.attrs(
			menuActionMarker,
			s.action,
			cluster ? s.actionFlow : view.sub ? s.actionPlacedSub : s.actionPlaced,
			!cluster &&
				view.reveal &&
				(view.sub ? s.actionRevealSub : s.actionReveal),
			view.railed && s.railHidden,
			props.styles,
		)
	const elementProps = () => ({
		...rest,
		'data-sidebar': 'menu-action',
		'data-show-on-hover': showOnHover() ? '' : undefined,
		...attrs(),
		class: joinClass(attrs().class, props.class),
		// The action often sits on a row composed via `render`: keep its click from
		// also triggering the row.
		onClick: (event: MouseEvent) => {
			event.stopPropagation()
			;(props.onClick as ((event: MouseEvent) => void) | undefined)?.(event)
		},
	})
	const inner = () => (
		<Show when={props.icon} fallback={props.children}>
			<Icon strokeWidth={1.5} {...stylex.attrs(s.actionIcon)} />
		</Show>
	)
	const Icon = dynamic(() => props.icon)
	return (
		<Show
			when={props.render}
			fallback={
				<button type="button" {...elementProps()}>
					{inner()}
				</button>
			}
		>
			{(render) => live(render, elementProps, { children: inner() })}
		</Show>
	)
}

// ─── SidebarMenuActions ──────────────────────────────────────────────────────

type SidebarMenuActionsOwn = {
	/** Hide the cluster until the row is hovered or focused. */
	showOnHover?: boolean
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}
export type SidebarMenuActionsProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof SidebarMenuActionsOwn
> &
	SidebarMenuActionsOwn

/**
 * Row-level cluster for more than one SidebarMenuAction. It owns the
 * positioning, and its actions publish the whole count to the row, so the
 * button reserves the exact gutter the cluster occupies.
 */
export function SidebarMenuActions(props: SidebarMenuActionsProps) {
	const native = omit(props, 'showOnHover', 'class', 'styles', 'children')
	const item = useContext(MenuItemContext)
	const rail = useIconRail()
	const view = {
		get sub() {
			return item?.isSubRow ?? false
		},
		get railed() {
			return rail.collapsed
		},
	}
	const attrs = () =>
		stylex.attrs(
			view.sub ? s.actionsSub : s.actions,
			props.showOnHover && (view.sub ? s.actionsRevealSub : s.actionsReveal),
			view.railed && s.railHidden,
			props.styles,
		)
	return (
		<div
			{...native}
			data-sidebar="menu-actions"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			<MenuActionsClusterContext
				value={{ showOnHover: () => props.showOnHover ?? false }}
			>
				{props.children}
			</MenuActionsClusterContext>
		</div>
	)
}

// ─── SidebarMenuBadge ────────────────────────────────────────────────────────

export type SidebarMenuBadgeProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class' | 'children'
> & {
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}

export function SidebarMenuBadge(props: SidebarMenuBadgeProps) {
	const native = omit(props, 'class', 'styles', 'children')
	const item = useContext(MenuItemContext)
	const rail = useIconRail()
	const view = {
		get lit() {
			return item?.isActiveRow() ?? false
		},
		get railed() {
			return rail.collapsed
		},
	}
	onSettled(() => {
		item?.setHasBadge(true)
		return () => item?.setHasBadge(false)
	})
	const attrs = () =>
		stylex.attrs(
			s.badge,
			view.lit && s.badgeLit,
			view.railed && s.railHidden,
			props.styles,
		)
	return (
		<div
			{...native}
			data-sidebar="menu-badge"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			{props.children}
		</div>
	)
}

// ─── SidebarMenuSkeleton ─────────────────────────────────────────────────────

// Native attributes land on the outer skeleton row.
type SidebarMenuSkeletonOwn = {
	showIcon?: boolean
	class?: string
	styles?: stylex.StyleXStyles
}
export type SidebarMenuSkeletonProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof SidebarMenuSkeletonOwn | 'children'
> &
	SidebarMenuSkeletonOwn

// Deterministic width cycle (not Math.random) so server and client render the
// same markup: a random width per render is a hydration mismatch.
const SKELETON_WIDTHS = ['62%', '74%', '55%', '82%', '68%']

export function SidebarMenuSkeleton(props: SidebarMenuSkeletonProps) {
	const native = omit(props, 'showIcon', 'class', 'styles')
	const id = createUniqueId()
	let sum = 0
	for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i)
	const width = SKELETON_WIDTHS[sum % SKELETON_WIDTHS.length]
	const rail = useIconRail()
	const view = {
		get railed() {
			return rail.collapsed
		},
	}
	const attrs = () => stylex.attrs(s.skeleton, props.styles)
	return (
		<div
			{...native}
			data-sidebar="menu-skeleton"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			<Show when={props.showIcon}>
				<div
					data-sidebar="menu-skeleton-icon"
					{...skeleton({}, s.skeletonIcon)}
				/>
			</Show>
			<div
				data-sidebar="menu-skeleton-text"
				{...skeleton({}, s.skeletonText, view.railed && s.railHidden)}
				style={`max-width:${width}`}
			/>
		</div>
	)
}

// ─── SidebarMenuSub ──────────────────────────────────────────────────────────

// Native attributes land on the sub-menu's <ul>.
type SidebarMenuSubOwn = {
	/**
	 * Built-in measured-height collapse. Omitted, the sub-menu is always visible;
	 * wire it to state (with a toggling SidebarMenuButton) for a collapsible
	 * tree.
	 *
	 * @default true
	 */
	open?: boolean
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}
export type SidebarMenuSubProps = Omit<
	JSX.HTMLAttributes<HTMLUListElement>,
	keyof SidebarMenuSubOwn
> &
	SidebarMenuSubOwn

export function SidebarMenuSub(props: SidebarMenuSubProps) {
	const native = omit(props, 'open', 'class', 'styles', 'children')
	// The sub-menu is NOT its own highlight scope: its rows join the surrounding
	// SidebarMenu, so one hover background glides from a parent row into its
	// children. Toggling flips the rows' visibility in place (they stay
	// registered), so the scope re-reads what is visible.
	const scope = useContext(MenuScopeContext)
	// The icon rail has no room for a tree: its sub-menus close (and leave the
	// keyboard order) until the sidebar expands again.
	const rail = useIconRail()
	const open = createMemo(() => (props.open ?? true) && !rail.collapsed)
	void scope
	const attrs = () => stylex.attrs(s.sub, props.styles)
	// UI SDK's Collapsible, controlled by `open`: the panel animates its measured
	// height and unmounts the rows while closed, so they leave the hover and the
	// keyboard order with it.
	return (
		<Collapsible open={open()} data-slot="sidebar-menu-sub-wrapper">
			<CollapsiblePanel {...stylex.attrs(s.subWrapper)}>
				<ul
					{...native}
					data-sidebar="menu-sub"
					{...attrs()}
					class={joinClass(attrs().class, props.class)}
				>
					{props.children}
				</ul>
			</CollapsiblePanel>
		</Collapsible>
	)
}

// ─── SidebarMenuSubButton ────────────────────────────────────────────────────

export type SidebarMenuSubButtonProps = Omit<
	JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
	'children' | 'class' | 'style'
> & {
	isActive?: boolean
	size?: 'sm' | 'md'
	icon?: IconComponent
	render?: RenderProp
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}

export function SidebarMenuSubButton(props: SidebarMenuSubButtonProps) {
	const item = useContext(MenuItemContext)
	const rest = omit(
		props,
		'isActive',
		'size',
		'icon',
		'render',
		'class',
		'styles',
		'children',
	)
	const lit = () => !!props.isActive || (item?.isHovered() ?? false)
	const attrs = () =>
		stylex.attrs(
			s.subButton,
			props.size === 'sm' && s.subButtonSm,
			props.isActive && s.buttonActive,
			(item?.focusRing() ?? true) && s.buttonRing,
			props.styles,
		)
	const inner = () => (
		<>
			<Show when={props.icon}>
				{(icon) => <RowGlyph icon={icon()} lit={lit()} />}
			</Show>
			{/* Sub-rows keep the parent rows' type size: only the row height steps
			    down. */}
			<MenuRowLabel
				content={props.children}
				lit={lit()}
				emphasized={!!props.isActive}
			/>
		</>
	)
	const elementProps = () => ({
		...rest,
		'data-sidebar': 'menu-sub-button',
		'data-size': props.size ?? 'md',
		'data-active': props.isActive ? 'true' : undefined,
		'aria-current': props.isActive ? ('page' as const) : undefined,
		tabindex: -1,
		...attrs(),
		class: joinClass(attrs().class, props.class),
		style: `${gutterVars(item)}${attrs().style ?? ''}`,
	})
	return (
		<Show when={props.render} fallback={<a {...elementProps()}>{inner()}</a>}>
			{(render) => live(render, elementProps, { children: inner() })}
		</Show>
	)
}
