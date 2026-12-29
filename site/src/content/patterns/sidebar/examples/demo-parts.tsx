import type { IconComponent } from '@celados/glaze/primitives/icon'
import type { JSX } from '@solidjs/web'

import { Avatar } from '@celados/glaze/avatar'
import {
	IconArrowLeft,
	IconBell,
	IconBrain,
	IconCalendar,
	IconCheck,
	IconChevronDown,
	IconChevronRight,
	IconChevronsUpDown,
	IconClock,
	IconCornerDownRight,
	IconFolder,
	IconGlobe,
	IconHome,
	IconInbox,
	IconLightbulb,
	IconLink,
	IconMail,
	IconMessageCircle,
	IconMoon,
	IconMoreHorizontal,
	IconMoreVertical,
	IconPalette,
	IconPanelLeft,
	IconPencil,
	IconPlay,
	IconPlus,
	IconSearch,
	IconSettings,
	IconShield,
	IconSlidersHorizontal,
	IconSquareLibrary,
	IconStar,
	IconUser,
	IconUsers,
	IconX,
} from '@celados/glaze/icons'
import { KeyCaps } from '@celados/glaze/kbd'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createSignal,
	For,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInput,
	SidebarInset,
	SidebarMenu,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	SidebarProvider,
	SidebarTrigger,
	useSidebar,
} from '~/patterns/blocks/sidebar'

import {
	sidebarAiNav,
	sidebarAiThreads,
	sidebarAiWorkspace,
	sidebarDocsUser,
	sidebarDocsWorkspace,
	userAvatar,
	type SidebarDocsIcon,
} from './demo-data'

// The pieces FF's Sidebar docs page builds its examples from
// (app/docs/sidebar/page.tsx "Shared demo scaffolding" and the registry blocks
// sidebar-workspace-header, sidebar-search-field, sidebar-user-footer,
// sidebar-inset-topbar), on the Sidebar pattern.

const canHover = '@media (hover: hover) and (pointer: fine)'

/**
 * Marks a row's button so a trailing part (shortcut caps, a parent's chevron)
 * can follow its hover and keyboard focus.
 */
export const rowMarker = stylex.defaultMarker()

export const icons: Record<SidebarDocsIcon, IconComponent> = {
	'arrow-left': IconArrowLeft,
	bell: IconBell,
	brain: IconBrain,
	calendar: IconCalendar,
	check: IconCheck,
	clock: IconClock,
	'corner-down-right': IconCornerDownRight,
	folder: IconFolder,
	globe: IconGlobe,
	home: IconHome,
	inbox: IconInbox,
	lightbulb: IconLightbulb,
	link: IconLink,
	mail: IconMail,
	'message-circle': IconMessageCircle,
	moon: IconMoon,
	'more-horizontal': IconMoreHorizontal,
	'more-vertical': IconMoreVertical,
	palette: IconPalette,
	'panel-left': IconPanelLeft,
	pencil: IconPencil,
	play: IconPlay,
	plus: IconPlus,
	search: IconSearch,
	settings: IconSettings,
	shield: IconShield,
	'sliders-horizontal': IconSlidersHorizontal,
	'square-library': IconSquareLibrary,
	star: IconStar,
	user: IconUser,
	users: IconUsers,
	x: IconX,
}

const iconSize = 16

export const s = stylex.create({
	// FF's SHELL_HEIGHT: h-[560px] md:h-[640px], full width.
	frame: {
		position: 'relative',
		display: 'flex',
		width: '100%',
		height: { default: 560, '@media (min-width: 768px)': 640 },
		overflow: 'hidden',
		backgroundColor: colors.background,
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	// FF's `aspect-square` frames (header & footer, callouts, collapse).
	frameSquare: { height: 'auto', aspectRatio: '1 / 1' },
	fill: { minHeight: 0, height: '100%' },
	shell: { height: '100%' },
	inset: { minHeight: 0 },
	insetFloating: { minHeight: 0, paddingTop: 8 },
	topbar: {
		display: 'flex',
		height: 48,
		flexShrink: 0,
		alignItems: 'center',
		gap: 8,
		paddingInline: 6,
	},
	topbarCaption: { fontSize: size.text, color: colors.mutedForeground },
	// The trigger fades with the peek: hidden while the overlay covers it, back
	// slightly late so it appears at its settled position.
	topbarTrigger: {
		transitionProperty: 'opacity',
		transitionDuration: '160ms',
		transitionDelay: '200ms',
	},
	// The brand tile sits in the row's leading slot: 20px at left 6px, centred
	// on the rows' 16px icon axis.
	tile: {
		position: 'absolute',
		left: 6,
		top: '50%',
		transform: 'translateY(-50%)',
		display: 'flex',
		width: 20,
		height: 20,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: shape.small,
		backgroundColor: colors.foreground,
		color: colors.background,
		fontSize: 10,
		// FF's WorkspaceTile: the micro step, 10px on a 12px line.
		lineHeight: '12px',
		fontVariationSettings: font.semibold,
		pointerEvents: 'none',
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
	},
	tileHidden: { opacity: 0 },
	menuTile: {
		display: 'flex',
		width: 20,
		height: 20,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: shape.small,
		fontSize: 10,
		// FF's WorkspaceTile: the micro step, 10px on a 12px line.
		lineHeight: '12px',
		fontVariationSettings: font.semibold,
		color: colors.background,
	},
	toneForeground: { backgroundColor: colors.foreground },
	toneMuted: { backgroundColor: colors.mutedForeground },
	toneFaint: {
		backgroundColor: `color-mix(in oklab, ${colors.mutedForeground} 60%, transparent)`,
	},
	// The peek trigger: over the tile's slot, cross-fading with it.
	peekTrigger: {
		position: 'absolute',
		left: 4,
		top: '50%',
		transform: 'translateY(-50%)',
		zIndex: 20,
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
	},
	peekShown: { opacity: 1 },
	peekHidden: { opacity: 0, pointerEvents: 'none' },
	pushName: { paddingLeft: 32 },
	logoRow: {
		position: 'relative',
		display: 'flex',
		height: 32,
		alignItems: 'center',
		paddingLeft: 32,
		paddingRight: 8,
	},
	// FF's header and footer blocks: the workspace name semibold, the user's
	// name regular, both in the foreground at rest.
	identity: { color: colors.foreground },
	identityStrong: {
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	name: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: size.text,
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	chevronSlot: {
		display: 'inline-flex',
		marginLeft: 'auto',
		color: colors.mutedForeground,
	},
	trailingSlot: {
		display: 'flex',
		width: 24,
		height: 24,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		marginLeft: 'auto',
		marginRight: -2,
		color: colors.mutedForeground,
	},
	avatarSlot: {
		display: 'flex',
		width: 20,
		height: 20,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		marginLeft: -2,
		marginRight: -2,
	},
	searchField: { position: 'relative' },
	searchGlyph: {
		position: 'absolute',
		left: 8,
		top: '50%',
		transform: 'translateY(-50%)',
		pointerEvents: 'none',
		color: colors.mutedForeground,
	},
	searchInput: { paddingLeft: 32, paddingRight: 48 },
	searchKbd: {
		position: 'absolute',
		right: 8,
		top: '50%',
		transform: 'translateY(-50%)',
		pointerEvents: 'none',
		opacity: 0,
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
	},
	searchKbdShown: { opacity: 1 },
	// Search and the action rows are ONE block: the field reads as the list's
	// first row, on the rows' own 2px rhythm.
	stack: { display: 'flex', flexDirection: 'column', gap: 2 },
	grow: { minWidth: 0, flex: 1 },
	// 24px buttons, row inset 6px: centres land on the section actions' axis.
	row: { display: 'flex', alignItems: 'center', gap: 4, paddingRight: 6 },
	iconButton: { width: 24, height: 24, flexShrink: 0 },
	actionKbd: {
		marginLeft: 'auto',
		opacity: {
			default: 0,
			[stylex.when.ancestor(':hover')]: { default: null, [canHover]: 1 },
			[stylex.when.ancestor(':focus-visible')]: 1,
		},
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
	},
	// Parent rows: a chevron in an action-sized slot, turned 90deg while open.
	chevronBox: {
		display: 'flex',
		width: 24,
		height: 24,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		marginLeft: 'auto',
		marginRight: -2,
	},
	chevronTurn: {
		display: 'inline-flex',
		transitionProperty: 'transform',
		transitionDuration: '160ms',
		transitionTimingFunction: 'cubic-bezier(0.2, 0, 0, 1)',
	},
	chevronTurned: { transform: 'rotate(90deg)' },
	chevronIcon: {
		color: colors.mutedForeground,
		transitionProperty: 'opacity',
		transitionDuration: '80ms',
	},
	chevronIconClosed: { opacity: 1 },
	// At rest an open row hides it: hover/focus on the row's own button reveals.
	chevronIconOpen: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover')]: 1,
				[stylex.when.ancestor(':focus-visible')]: 1,
			},
		},
	},
	// A row held in its hovered state: the spotlight of the actions demo.
	pinnedRow: {
		backgroundColor: colors.hover,
		paddingRight: 'var(--row-gutter-hover)',
	},
	pinnedActions: { opacity: 1 },
	pinnedAction: { backgroundColor: colors.hover, color: colors.foreground },
	spotlight: { position: 'relative', alignSelf: 'stretch', width: '100%' },
})

/**
 * A sidebar tooltip: a few words (and a keystroke) above or below a control.
 * `open` pins it (`true` open, `false` never); omitted, it follows hover and
 * focus.
 */
export function Tip(props: {
	content: string
	shortcut?: string
	side?: 'top' | 'bottom' | 'left' | 'right'
	open?: boolean
	render: (trigger: Record<string, unknown>) => JSX.Element
}) {
	const [shown, setShown] = createSignal(false)
	return (
		<Tooltip
			shortcut={props.shortcut}
			open={props.open ?? shown()}
			disabled={props.open === false}
			onOpenChange={(open) => setShown(open)}
		>
			<TooltipTrigger render={(trigger) => props.render(trigger)} />
			<TooltipContent side={props.side ?? 'top'}>
				{props.content}
			</TooltipContent>
		</Tooltip>
	)
}

/** A 24px ghost icon button of a header or footer row, with its tooltip. */
export function HeaderIconButton(props: {
	icon: IconComponent
	label: string
	shortcut?: string
	side: 'top' | 'bottom'
}) {
	const Glyph = dynamic(() => props.icon)
	return (
		<Tip
			content={props.label}
			shortcut={props.shortcut}
			side={props.side}
			render={(trigger) => (
				<button
					type="button"
					{...trigger}
					aria-label={props.label}
					{...button({ variant: 'ghost', iconOnly: true }, s.iconButton)}
				>
					<Glyph {...buttonStyle().icon()} />
				</button>
			)}
		/>
	)
}

/** A 20px letter tile in the workspace menu rows. */
function Tile(props: {
	label: string
	tone: 'foreground' | 'muted' | 'faint'
}) {
	return (
		<span
			{...stylex.attrs(
				s.menuTile,
				props.tone === 'foreground' && s.toneForeground,
				props.tone === 'muted' && s.toneMuted,
				props.tone === 'faint' && s.toneFaint,
			)}
		>
			{props.label}
		</span>
	)
}

/** The workspace switcher's rows: the workspaces (one chosen), then "New". */
export function WorkspaceMenuItems() {
	const workspaces = sidebarDocsWorkspace.menu.filter(
		(item): item is Extract<typeof item, { tone: string }> => 'tone' in item,
	)
	return (
		<>
			<MenuRadioGroup defaultValue={workspaces[0]!.label}>
				<For each={workspaces}>
					{(workspace) => (
						<MenuRadioItem
							value={workspace.label}
							label={workspace.label}
							icon={() => <Tile label={workspace.tile} tone={workspace.tone} />}
						/>
					)}
				</For>
			</MenuRadioGroup>
			<MenuItem label="New workspace" icon={IconPlus} />
		</>
	)
}

/**
 * The workspace brand row (block sidebar-workspace-header): a switcher menu, or
 * the non-interactive lockup. While the sidebar only peeks, a SidebarTrigger
 * takes the tile's slot so the overlay never hides the way to pin it.
 */
export function WorkspaceHeader(props: {
	name: string
	tile: string
	menu?: boolean
}) {
	const sb = useSidebar()
	const peeking = () => sb.isPeeking
	const trigger = () => (
		<SidebarTrigger
			aria-hidden={peeking() ? undefined : 'true'}
			tabindex={peeking() ? undefined : -1}
			styles={[s.peekTrigger, peeking() ? s.peekShown : s.peekHidden]}
		/>
	)
	const tile = () => (
		<span
			aria-hidden="true"
			{...stylex.attrs(s.tile, peeking() && s.tileHidden)}
		>
			{props.tile}
		</span>
	)
	return (
		<Show
			when={props.menu}
			fallback={
				<div {...stylex.attrs(s.logoRow)}>
					{trigger()}
					{tile()}
					<span {...stylex.attrs(s.name)}>{props.name}</span>
				</div>
			}
		>
			<SidebarMenu aria-label="Workspace">
				<SidebarMenuItem>
					{trigger()}
					<Menu>
						<MenuTrigger
							render={(menuTrigger) => (
								<SidebarMenuButton
									{...menuTrigger}
									aria-label="Switch workspace"
									styles={s.pushName}
									labelStyles={s.identityStrong}
									label={props.name}
									icon={tile()}
									trailing={
										<span {...stylex.attrs(s.chevronSlot)}>
											<IconChevronDown size={iconSize} strokeWidth={1.5} />
										</span>
									}
								/>
							)}
						/>
						<MenuContent align="start">
							<WorkspaceMenuItems />
						</MenuContent>
					</Menu>
				</SidebarMenuItem>
			</SidebarMenu>
		</Show>
	)
}

/** The header's search field: the shortcut caps wait for hover or focus. */
export function SearchField(props: {
	placeholder?: string
	shortcut?: string
}) {
	const [shown, setShown] = createSignal(false)
	return (
		<div
			{...stylex.attrs(s.searchField)}
			onPointerEnter={() => setShown(true)}
			onPointerLeave={() => setShown(false)}
			onFocusIn={() => setShown(true)}
			onFocusOut={() => setShown(false)}
		>
			<IconSearch
				size={iconSize}
				strokeWidth={1.5}
				{...stylex.attrs(s.searchGlyph)}
			/>
			<SidebarInput
				placeholder={props.placeholder ?? 'Search…'}
				aria-label="Search"
				styles={s.searchInput}
			/>
			<KeyCaps
				aria-hidden="true"
				keys={props.shortcut ?? 'mod+k'}
				styles={[s.searchKbd, shown() && s.searchKbdShown]}
			/>
		</div>
	)
}

/** An action row whose shortcut caps show with the row's hover. */
export function ActionRow(props: {
	icon: IconComponent
	label: string
	shortcut?: string
}) {
	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				icon={props.icon}
				label={props.label}
				styles={rowMarker}
				trailing={
					props.shortcut ? (
						<KeyCaps
							aria-hidden="true"
							keys={props.shortcut}
							styles={s.actionKbd}
						/>
					) : undefined
				}
			/>
		</SidebarMenuItem>
	)
}

/** The footer's user row: identity on the outer edge, its menu opens upward. */
export function UserFooter(props: { grow?: boolean; name?: string }) {
	const name = () => props.name ?? sidebarDocsUser.name
	return (
		<SidebarMenu aria-label="User" styles={props.grow ? s.grow : undefined}>
			<SidebarMenuItem>
				<Menu>
					<MenuTrigger
						render={(trigger) => (
							<SidebarMenuButton
								{...trigger}
								aria-label="Open user menu"
								labelStyles={s.identity}
								label={name()}
								icon={
									<span {...stylex.attrs(s.avatarSlot)} data-guide-img="">
										<Avatar
											size="sm"
											name={name()}
											src={userAvatar}
											aria-hidden="true"
										/>
									</span>
								}
								trailing={
									<span data-guide="" {...stylex.attrs(s.trailingSlot)}>
										<IconChevronsUpDown size={iconSize} strokeWidth={1.5} />
									</span>
								}
							/>
						)}
					/>
					<MenuContent side="top" align="start">
						<For each={sidebarDocsUser.menu}>
							{(item) => (
								<MenuItem label={item.label} icon={icons[item.icon]} />
							)}
						</For>
					</MenuContent>
				</Menu>
			</SidebarMenuItem>
		</SidebarMenu>
	)
}

/** The main region's topbar: the trigger hides while the sidebar only peeks. */
export function InsetTopbar(props: { title?: JSX.Element }) {
	const sb = useSidebar()
	return (
		<header {...stylex.attrs(s.topbar)}>
			<SidebarTrigger
				styles={[s.topbarTrigger, sb.isPeeking ? s.peekHidden : s.peekShown]}
			/>
			<span {...stylex.attrs(s.topbarCaption)}>{props.title}</span>
		</header>
	)
}

/** One chevron-right in an action-sized slot, turned while the row is open. */
export function RowChevron(props: { open: boolean }) {
	return (
		<span {...stylex.attrs(s.chevronBox)}>
			<span {...stylex.attrs(s.chevronTurn, props.open && s.chevronTurned)}>
				<IconChevronRight
					size={iconSize}
					strokeWidth={1.5}
					{...stylex.attrs(
						s.chevronIcon,
						props.open ? s.chevronIconOpen : s.chevronIconClosed,
					)}
				/>
			</span>
		</span>
	)
}

/**
 * A bounded app-shell frame: the provider fills it instead of the viewport.
 * `square` trades the fixed height for a square.
 */
export function ShellFrame(props: { children: JSX.Element; square?: boolean }) {
	return (
		<div
			data-docs-frame=""
			{...stylex.attrs(s.frame, props.square && s.frameSquare)}
		>
			{props.children}
		</div>
	)
}

/**
 * True below the sidebar's own 768px breakpoint (FF's useNarrowFrame). The
 * previews pin `mobileBreakpoint={0}` to stay a rail, so on a phone they ask
 * this instead and spend the frame's width on the rail. False on the server
 * and the first client render, corrected once mounted.
 */
function createNarrowFrame() {
	const [narrow, setNarrow] = createSignal(false)
	onSettled(() => {
		const query = matchMedia('(max-width: 767px)')
		const sync = () => setNarrow(query.matches)
		sync()
		query.addEventListener('change', sync)
		return () => query.removeEventListener('change', sync)
	})
	return narrow
}

/**
 * Every preview's provider: scoped to the frame, no cookie, and pinned to a
 * rail (`mobileBreakpoint={0}`): a drawer inside the frame would hide the thing
 * being shown. `narrowWidth` is the rail's width on a phone.
 */
export function DemoProvider(props: {
	children: JSX.Element
	peek?: 'hover' | 'click' | 'none'
	open?: boolean
	onOpenChange?: (open: boolean) => void
	narrowWidth?: string
}) {
	const narrow = createNarrowFrame()
	return (
		<SidebarProvider
			persist={false}
			mobileBreakpoint={0}
			width={narrow() ? props.narrowWidth : undefined}
			styles={s.fill}
			peek={props.peek}
			open={props.open}
			onOpenChange={props.onOpenChange}
		>
			{props.children}
		</SidebarProvider>
	)
}

/**
 * The rail-only shell: a static sidebar beside a blank main region. On a phone
 * the main region goes and the rail takes the whole frame.
 */
export function DemoRailShell(props: {
	children: JSX.Element
	square?: boolean
}) {
	const narrow = createNarrowFrame()
	return (
		<ShellFrame square={props.square}>
			<DemoProvider narrowWidth="100%">
				<Sidebar collapsible="none" styles={s.shell}>
					{props.children}
				</Sidebar>
				<Show when={!narrow()}>
					<SidebarInset styles={s.inset}>
						<InsetTopbar />
					</SidebarInset>
				</Show>
			</DemoProvider>
		</ShellFrame>
	)
}

/** Workspace menu + search: the header block every example shares. */
export function DemoHeader() {
	return (
		<SidebarHeader>
			<WorkspaceHeader name={sidebarAiWorkspace} tile="A" menu />
			<SearchField />
		</SidebarHeader>
	)
}

/** The page's top-level nav, flat (layouts) or as a tree (nesting rows). */
function DemoMenu(props: { nested?: boolean }) {
	const nested = () => props.nested ?? true
	const [open, setOpen] = createSignal<Record<string, boolean>>({ Chat: true })
	const [current, setCurrent] = createSignal<string>(
		untrack(nested) ? sidebarAiNav[0].children[0].label : sidebarAiNav[0].label,
	)
	return (
		<SidebarGroup collapsible>
			<SidebarGroupHeader>
				<SidebarGroupLabel>Workspace</SidebarGroupLabel>
			</SidebarGroupHeader>
			<SidebarGroupContent>
				<SidebarMenu>
					<For each={sidebarAiNav}>
						{(item) => (
							<SidebarMenuItem>
								<Show
									when={nested()}
									fallback={
										<SidebarMenuButton
											icon={icons[item.icon]}
											isActive={item.label === current()}
											onClick={() => setCurrent(item.label)}
											label={item.label}
										/>
									}
								>
									{/* Parents only expand and collapse: the current-page
									    highlight lives on the selected child alone. */}
									<SidebarMenuButton
										icon={icons[item.icon]}
										styles={rowMarker}
										onClick={() =>
											setOpen((prev) => ({
												...prev,
												[item.label]: !prev[item.label],
											}))
										}
										aria-expanded={open()[item.label] ? 'true' : 'false'}
										label={item.label}
										trailing={<RowChevron open={!!open()[item.label]} />}
									/>
									<SidebarMenuSub open={!!open()[item.label]}>
										<For each={item.children}>
											{(child) => (
												<SidebarMenuSubItem>
													<SidebarMenuSubButton
														href="#"
														isActive={child.label === current()}
														onClick={(event: MouseEvent) => {
															event.preventDefault()
															setCurrent(child.label)
														}}
													>
														{child.label}
													</SidebarMenuSubButton>
													<Show when={'badge' in child && child.badge}>
														{(badge) => (
															<SidebarMenuBadge>{badge()}</SidebarMenuBadge>
														)}
													</Show>
												</SidebarMenuSubItem>
											)}
										</For>
									</SidebarMenuSub>
								</Show>
							</SidebarMenuItem>
						)}
					</For>
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	)
}

/** The standard demo shell: rail and main together, in one of the layouts. */
export function DemoShell(props: {
	variant?: 'sidebar' | 'floating' | 'inset'
	side?: 'left' | 'right'
}) {
	return (
		<ShellFrame>
			<DemoProvider narrowWidth="11rem">
				<Sidebar variant={props.variant} side={props.side} styles={s.shell}>
					<DemoHeader />
					<SidebarContent>
						<DemoMenu nested={false} />
					</SidebarContent>
					<SidebarFooter>
						<UserFooter />
					</SidebarFooter>
				</Sidebar>
				{/* The floating card sits in a gutter: the main region pads its top so
				    the two headers line up. */}
				<SidebarInset
					styles={props.variant === 'floating' ? s.insetFloating : s.inset}
				>
					<InsetTopbar />
				</SidebarInset>
			</DemoProvider>
		</ShellFrame>
	)
}

/** Thread rows with a status dot and a count (the first `count` threads). */
export function ThreadRows(props: { count: number }) {
	return (
		<For each={sidebarAiThreads.slice(0, props.count)}>
			{(thread) => (
				<SidebarMenuItem>
					<SidebarMenuButton status={thread.status} label={thread.label} />
					<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>
				</SidebarMenuItem>
			)}
		</For>
	)
}

/**
 * The gates of the demos that pin a hover: the pin only holds while the demo is
 * on screen (from half a screen before it arrives, so the pinned tooltip is up
 * when the demo scrolls in rather than popping in after) and until the
 * visitor's own pointer takes over (pointermove covers a pointer resting
 * inside at mount, pointerdown covers touch).
 */
export function createSpotlight() {
	const [cursorInside, setCursorInside] = createSignal(false)
	const [inView, setInView] = createSignal(false)
	const [frame, setFrame] = createSignal<HTMLElement | undefined>()
	createEffect(frame, (element) => {
		if (!element) return
		const observer = new IntersectionObserver(
			([entry]) => setInView(entry!.isIntersecting),
			{ threshold: 0.5, rootMargin: '50% 0px' },
		)
		observer.observe(element)
		return () => observer.disconnect()
	})
	return {
		held: () => inView() && !cursorInside(),
		props: {
			ref: (element: HTMLDivElement) => setFrame(element),
			onPointerEnter: () => setCursorInside(true),
			onPointerMove: () => setCursorInside(true),
			onPointerDown: () => setCursorInside(true),
			onPointerLeave: () => setCursorInside(false),
			...stylex.attrs(s.spotlight),
		},
	}
}
