import type { JSX } from '@solidjs/web'

import {
	Drawer,
	DrawerBackdrop,
	DrawerContent,
	DrawerTitle,
} from '@celados/glaze/drawer'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import { createEffect, omit, Show } from 'solid-js'

import {
	joinClass,
	SidebarShell,
	styleText,
	useSidebar,
	type SidebarCollapsible,
	type SidebarSide,
	type SidebarVariant,
} from './core'
import { shellMarker } from './markers.stylex'
import { sidebarStyles as s } from './styles'

// ─── Mobile drawer ───────────────────────────────────────────────────────────
//
// Below the breakpoint the sidebar is UI SDK's Drawer (Glaze's look): it owns
// the scroll lock, the focus trap, Escape and outside-press dismissal, the
// swipe, and focus return to what opened it. Picking a row closes it: a row
// that navigates or selects ends the visit, while a row that only toggles a
// sub-tree (it carries `aria-expanded`) keeps it open.

const PICKED_ROW =
	'[data-sidebar="menu-button"]:not([aria-expanded]), [data-sidebar="menu-sub-button"]:not([aria-expanded])'

function SidebarSheet(props: {
	side: SidebarSide
	open: boolean
	onOpenChange: (open: boolean) => void
	/** Where focus returns on close: the provider's SidebarTrigger. */
	finalFocus: () => HTMLElement | undefined
	/** The provider's `widthMobile`. */
	width: string
	children?: JSX.Element
}) {
	return (
		<Drawer
			side={props.side}
			open={props.open}
			onOpenChange={(open) => props.onOpenChange(open)}
		>
			<DrawerBackdrop />
			<DrawerContent
				styles={[
					s.sheet,
					s.sheetWidth(props.width),
					props.side === 'left' ? s.sheetLeft : s.sheetRight,
				]}
				data-sidebar="sidebar"
				data-mobile="true"
				data-side={props.side}
				// The drawer has no DrawerTrigger of its own (SidebarTrigger toggles
				// the provider), so focus goes back to that trigger explicitly; left
				// to UI SDK it returns to whatever held focus before, the body after
				// a tap or the shortcut.
				finalFocus={() => props.finalFocus()}
				onClick={(event: MouseEvent) => {
					const row = (event.target as Element | null)?.closest(PICKED_ROW)
					// `defaultPrevented` is not an opt-out: a client-side router's
					// link prevents the default on every navigation, and that pick
					// must close the drawer like any other.
					if (row && !row.matches(':disabled, [aria-disabled="true"]'))
						props.onOpenChange(false)
				}}
			>
				{/* Names the dialog for assistive technology. */}
				<DrawerTitle {...stylex.attrs(s.srOnly)}>Sidebar</DrawerTitle>
				{props.children}
			</DrawerContent>
		</Drawer>
	)
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

// Native attributes land on the desktop shell (data-slot="sidebar").
type SidebarOwn = {
	side?: SidebarSide
	variant?: SidebarVariant
	/**
	 * How the desktop sidebar collapses. `offcanvas` slides it off its edge;
	 * `icon` narrows it to a rail of its rows' icons (`size.sidebarIcon` wide),
	 * each row's label moving into a tooltip; `none` keeps it static. The mobile
	 * sheet is the same in every mode.
	 *
	 * @default 'offcanvas'
	 */
	collapsible?: SidebarCollapsible
	/** The `sidebar` variant's inner-edge border. @default true */
	bordered?: boolean
	/**
	 * Pin the rail's tooltip open (`true`) or closed (`false`); `undefined`
	 * leaves it on hover. Dragging always hides it.
	 */
	railTooltipOpen?: boolean
	/** Render the built-in resize/collapse rail. @default true */
	rail?: boolean
	class?: string
	/** Compose overrides on the shell before serialization. */
	styles?: stylex.StyleXStyles
	style?: JSX.CSSProperties | string
	children?: JSX.Element
}
export type SidebarProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof SidebarOwn | 'ref'
> &
	SidebarOwn

export function Sidebar(props: SidebarProps) {
	const sb = useSidebar()
	const native = omit(
		props,
		'side',
		'variant',
		'collapsible',
		'bordered',
		'railTooltipOpen',
		'rail',
		'class',
		'styles',
		'style',
		'children',
	)
	const side = () => props.side ?? 'left'
	const variant = () => props.variant ?? 'sidebar'
	// Members, not same-scope arrows: StyleX inlines the latter at build time.
	const view = {
		get side() {
			return props.side ?? 'left'
		},
		get variant() {
			return props.variant ?? 'sidebar'
		},
	}
	// The provider mirrors the side into the default shortcut ("[" / "]") and the
	// rail handle.
	createEffect(side, (next) => {
		sb.registerSide(next)
	})
	const staticAttrs = () =>
		stylex.attrs(
			shellMarker,
			s.staticColumn,
			view.side === 'right' && s.shellRight,
			props.styles,
		)
	const staticBody = () =>
		stylex.attrs(
			s.body,
			view.variant === 'sidebar' &&
				(props.bordered ?? true) &&
				(view.side === 'left' ? s.borderRight : s.borderLeft),
		)
	return (
		<Show
			when={props.collapsible !== 'none'}
			fallback={
				<div
					{...native}
					data-slot="sidebar"
					data-variant={variant()}
					data-side={side()}
					{...staticAttrs()}
					class={joinClass(staticAttrs().class, props.class)}
					// oxlint-disable-next-line glaze-stylex/no-conflicting-attrs -- sidebar sizes merge the spread's own style and the caller's explicitly
					style={`width:${sb.width};${staticAttrs().style ?? ''}${styleText(props.style)}`}
				>
					<div data-sidebar="sidebar" {...staticBody()}>
						{props.children}
					</div>
				</div>
			}
		>
			{/* The desktop shell stays MOUNTED across the drawer breakpoint: its
			    breakpoint styles fade it out (opacity + display, allow-discrete)
			    instead of this component unmounting it, which snapped the rail away
			    the instant the window shrank. The sheet mounts alongside it below
			    the breakpoint; the hidden shell costs nothing visible. */}
			<Show when={sb.isMobile}>
				<SidebarSheet
					side={side()}
					open={sb.openMobile}
					onOpenChange={(open) => sb.setOpenMobile(open)}
					finalFocus={sb.trigger}
					width={sb.widthMobile}
				>
					{props.children}
				</SidebarSheet>
			</Show>
			<SidebarShell
				{...native}
				side={side()}
				variant={variant()}
				collapsible={props.collapsible === 'icon' ? 'icon' : 'offcanvas'}
				bordered={props.bordered}
				rail={props.rail}
				railTooltipOpen={props.railTooltipOpen}
				class={props.class}
				styles={props.styles}
				style={props.style}
			>
				{props.children}
			</SidebarShell>
		</Show>
	)
}

// ─── SidebarContent ──────────────────────────────────────────────────────────

// Native attributes land on the content element (data-sidebar="content").
export type SidebarContentProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class' | 'children'
> & {
	class?: string
	/** StyleX overrides on the scroll root, composed after the pattern's. */
	styles?: stylex.StyleXStyles
	/** StyleX overrides on the scroll viewport (the scroller). */
	viewportStyles?: stylex.StyleXStyles
	children?: JSX.Element
}

/**
 * The sidebar's scrolling middle: a Glaze ScrollArea whose content fades
 * toward the edge with more to scroll (FF's scroll-fade), in the rail, the
 * peek card and the drawer alike.
 */
export function SidebarContent(props: SidebarContentProps) {
	const native = omit(props, 'class', 'styles', 'viewportStyles', 'children')
	return (
		<ScrollArea styles={[s.content, props.styles]} class={props.class}>
			<ScrollAreaViewport fade="vertical" styles={props.viewportStyles}>
				{/* The content box sizes to its rows' width by default: forced
				    back to a shrinkable block so long labels truncate. */}
				<ScrollAreaContent styles={s.contentBlock}>
					<div
						{...native}
						data-sidebar="content"
						{...stylex.attrs(s.contentInner)}
					>
						{props.children}
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}

export {
	SIDEBAR_COLLAPSE_SLOP,
	SIDEBAR_COOKIE_MAX_AGE,
	SIDEBAR_COOKIE_NAME,
	SIDEBAR_KEYBOARD_SHORTCUT,
	SIDEBAR_KEYBOARD_SHORTCUT_RIGHT,
	SIDEBAR_MAX_WIDTH,
	SIDEBAR_MIN_WIDTH,
	SIDEBAR_WIDTH,
	SIDEBAR_WIDTH_MOBILE,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupAction,
	SidebarGroupActions,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInput,
	SidebarInset,
	SidebarProvider,
	SidebarRail,
	SidebarSeparator,
	SidebarTrigger,
	useSidebar,
} from './core'
export type {
	SidebarCollapsible,
	SidebarContextValue,
	SidebarGroupActionProps,
	SidebarGroupLabelProps,
	SidebarGroupProps,
	SidebarInputProps,
	SidebarProviderProps,
	SidebarRailProps,
	SidebarSectionProps,
	SidebarSide,
	SidebarTriggerProps,
	SidebarVariant,
} from './core'
export {
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuActions,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSkeleton,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from './menu'
export type {
	SidebarMenuActionProps,
	SidebarMenuActionsProps,
	SidebarMenuBadgeProps,
	SidebarMenuButtonProps,
	SidebarMenuItemProps,
	SidebarMenuProps,
	SidebarMenuSkeletonProps,
	SidebarMenuSubButtonProps,
	SidebarMenuSubProps,
} from './menu'
