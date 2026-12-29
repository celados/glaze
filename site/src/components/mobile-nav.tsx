import type { JSX } from '@solidjs/web'

import {
	IconChevronsUpDown,
	IconSearch,
	IconSlidersHorizontal,
	IconX,
} from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { popoverStyle } from '@celados/glaze/stylex/popover'
import { selectStyle } from '@celados/glaze/stylex/select'
import { surfaceStyleList } from '@celados/glaze/stylex/surface'
import { SurfaceProvider } from '@celados/glaze/surface'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import { useLocation } from '@solidjs/router'
import * as stylex from '@stylexjs/stylex'
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/solid/popover'
import {
	createEffect,
	createSignal,
	onSettled,
	Show,
	useContext,
} from 'solid-js'

import { pageBySlug } from '../content/pages'
import { SettingsContext } from '../lib/settings-context'
import { floatingMarker } from '../styles/markers.stylex'
import { scrollFade } from '../styles/scroll-fade'
import { RailNav, railRows } from './rail-nav'
import { MobileSettings } from './settings-panel'

// The site's navigation below the rail's breakpoint (FF's MobileNav): a bar
// floating over the bottom of the page, in reach of the thumb. On the left, a
// pill names the page you are on; pressing it opens every page in a menu above
// it, which scrolls inside its own height under a search field that filters
// the rows as you type. On the right, the settings, in a menu above their
// button. Either control stays where it is while its menu is open, and turns
// into the close for it.

const xl = '@media (min-width: 1280px)'
const canHover = '@media (hover: hover) and (pointer: fine)'

/** As tall as a menu gets: it starts 8px above the bar's controls, and leaves
 *  the top of the page clear. */
const MENU_MAX_H = 'min(34rem, calc(100svh - 9.5rem))'
/** Room for the pill beside the settings button (the bar's two 24px insets,
 *  its 12px gap, the 48px button), so a long page name truncates. */
const PILL_MAX_W = 'calc(100vw - 6.75rem)'
/** The menus' surface, a popover's: what opens inside them (a word's list)
 *  reads it and lands a step above. */
const MENU_SURFACE = 3

const s = stylex.create({
	// A press anywhere else closes the menu, and goes no further.
	catcher: {
		display: { default: 'block', [xl]: 'none' },
		position: 'fixed',
		inset: 0,
		zIndex: 31,
	},
	// The page content's own 24px at the sides.
	bar: {
		display: { default: 'flex', [xl]: 'none' },
		position: 'fixed',
		insetInline: 0,
		bottom: 0,
		zIndex: 32,
		alignItems: 'flex-end',
		justifyContent: 'space-between',
		gap: 12,
		paddingInline: 24,
		paddingTop: 12,
		paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
		pointerEvents: 'none',
	},
	nav: { position: 'relative', display: 'flex', minWidth: 0 },
	side: { position: 'relative', display: 'flex', flexShrink: 0 },
	// Both floating controls, 48px tall, behaving as the library's icon button
	// does: its focus ring, and glyphs that draw a step heavier under the
	// pointer. The surface is a layer of its own, so a press can move it.
	floating: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		height: 48,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: font.sans,
		cursor: 'pointer',
		userSelect: 'none',
		whiteSpace: 'nowrap',
		pointerEvents: 'auto',
		outline: {
			default: 'none',
			':focus-visible': `1px solid ${brand.focusRing}`,
		},
		outlineOffset: 0,
	},
	// The pill and the settings button are round only when the site is set to
	// pill; otherwise they take the menus' own corners, floating the way the
	// menus above them do.
	round: { borderRadius: shape.round },
	cornered: { borderRadius: shape.container },
	pill: {
		maxWidth: PILL_MAX_W,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.semibold,
		// Drawing in is the exit tween, which cannot dip under the circle; the
		// way back out rides the spring.
		transitionProperty: 'width',
		transitionDuration: {
			default: motion.moderateSpringDuration,
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	pillOpen: {
		transitionDuration: {
			default: '120ms',
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: 'ease-in',
	},
	width: (width: string) => ({ width }),
	square: { width: 48, justifyContent: 'center' },
	// The controls' surface: the page's own, lifted. Pressed, it draws in by
	// 1px a side, at the Button's pace (80ms down, 180ms back up).
	surface: {
		position: 'absolute',
		inset: { default: 0, [stylex.when.ancestor(':active', floatingMarker)]: 1 },
		borderRadius: 'inherit',
		pointerEvents: 'none',
		transitionProperty: 'inset',
		transitionDuration: {
			default: '180ms',
			[stylex.when.ancestor(':active', floatingMarker)]: '80ms',
		},
		transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
	},
	// Over the surface, the ghost button's fill: under the pointer, pressed,
	// and held at the pressed step while the control's menu is open.
	fill: {
		position: 'absolute',
		inset: 0,
		borderRadius: 'inherit',
		backgroundColor: {
			default: 'transparent',
			[stylex.when.ancestor(':hover', floatingMarker)]: {
				default: null,
				[canHover]: colors.hover,
			},
			[stylex.when.ancestor(':active', floatingMarker)]: {
				default: colors.active,
				[canHover]: colors.active,
			},
		},
		transitionProperty: 'background-color',
		transitionDuration: '80ms',
	},
	held: { backgroundColor: colors.active },
	// The clip is the content's, not the pill's: the surface casts its shadow
	// past the pill's edge.
	clip: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		width: '100%',
		height: '100%',
		overflow: 'hidden',
		borderRadius: 'inherit',
	},
	sizer: {
		position: 'absolute',
		left: 0,
		top: 0,
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		width: 'max-content',
		paddingLeft: 20,
		paddingRight: 14,
		visibility: 'hidden',
		pointerEvents: 'none',
	},
	sizerGlyph: { width: 16, height: 16, flexShrink: 0 },
	// The pill's name, held at the pill's full width, so the name is clipped
	// by the closing pill rather than truncated letter by letter.
	named: {
		display: 'flex',
		flexShrink: 0,
		minWidth: 0,
		alignItems: 'center',
		gap: 8,
		paddingLeft: 20,
		paddingRight: 14,
	},
	name: { overflow: 'hidden', textOverflow: 'ellipsis' },
	chevrons: {
		flexShrink: 0,
		width: 16,
		height: 16,
		color: colors.mutedForeground,
	},
	closeCell: {
		position: 'absolute',
		left: 0,
		top: 0,
		display: 'grid',
		placeItems: 'center',
		width: 48,
		height: 48,
	},
	cell: { position: 'relative', display: 'grid', width: 20, height: 20 },
	layer: { gridColumnStart: 1, gridRowStart: 1, display: 'flex' },
	glyph: {
		width: 20,
		height: 20,
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(':hover', floatingMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: 'stroke-width',
		transitionDuration: '80ms',
	},
	// The system's icon swap: two layers in one cell, crossfading with a touch
	// of blur and scale. The arriving one always outlasts the leaving one.
	swap: {
		transitionProperty: 'opacity, scale, filter',
		transitionTimingFunction: 'ease-out',
		transitionDuration: {
			default: motion.fastDuration,
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
	},
	shown: { opacity: 1, scale: 1, filter: 'blur(0px)' },
	away: {
		opacity: 0,
		scale: { default: 0.6, '@media (prefers-reduced-motion: reduce)': 1 },
		filter: {
			default: 'blur(4px)',
			'@media (prefers-reduced-motion: reduce)': 'none',
		},
		transitionTimingFunction: 'ease-in',
		transitionDuration: {
			default: '60ms',
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
	},
	// A label would only look squeezed: it leaves without scaling.
	still: { scale: 1 },
	// 288px: the settings inside get the 256px the right panel gives them.
	// The bar lets presses through to the page; its menus take them again
	// (pointer-events inherits into the top layer).
	menu: {
		pointerEvents: 'auto',
		width: 'min(18rem, calc(100vw - 3rem))',
		maxWidth: 'none',
		maxHeight: 'none',
	},
	// A set height, not a ceiling: the field stays where it is while the rows
	// under it come and go.
	pages: {
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0,
		height: MENU_MAX_H,
	},
	// The menus' own search field, here over the pages: its icon starts where
	// the rows' names do, 16px in.
	search: {
		position: 'relative',
		height: 48,
		margin: 0,
		paddingBlock: 0,
		paddingInline: 16,
		backgroundColor: 'transparent',
	},
	// FF's field keeps the ladder's leading: 24px, 20px at compact size.
	searchLine: { lineHeight: '24px' },
	searchLineCompact: { lineHeight: '20px' },
	list: { flexGrow: 1, minHeight: 0 },
	listViewport: { height: '100%', overscrollBehavior: 'contain' },
	listContent: { paddingBlock: 4 },
	empty: { display: 'block' },
	settingsViewport: { maxHeight: MENU_MAX_H, overscrollBehavior: 'contain' },
	settings: { padding: 16 },
})

const field = selectStyle()
const panel = popoverStyle({ level: MENU_SURFACE })
// A popover's surface with the bar's own lift (FF's surfaceClasses(3, 6)).
const lift = surfaceStyleList({ level: MENU_SURFACE, shadow: 6 })
// The controls: the same surface a step less lifted (surfaceClasses(3, 5)).
const floatingLift = surfaceStyleList({ level: MENU_SURFACE, shadow: 5 })

/** The name the pill shows: the page you are on. */
function pageName(pathname: string): string {
	if (pathname === '/') return 'Home'
	const row = railRows.find((candidate) => candidate.href === pathname)
	if (row) return row.title
	const slug = pathname.startsWith('/docs/')
		? pathname.slice('/docs/'.length)
		: undefined
	return (slug && pageBySlug.get(slug)?.title) || 'Menu'
}

/** The surface, and over it the ghost button's fill. */
function FloatingSurface(props: { held: boolean }) {
	return (
		<span aria-hidden="true" {...stylex.props(...floatingLift, s.surface)}>
			<span {...stylex.props(s.fill, props.held && s.held)} />
		</span>
	)
}

/** A menu's content above its control, growing from that control's corner. */
function BarMenu(props: {
	label: string
	align: 'start' | 'end'
	scope?: boolean
	children: JSX.Element
}) {
	return (
		<PopoverContent
			side="top"
			align={props.align}
			sideOffset={8}
			collisionPadding={24}
			aria-label={props.label}
			data-settings-scope={props.scope ? '' : undefined}
			{...panel.content(...lift, s.menu)}
		>
			<SurfaceProvider value={MENU_SURFACE}>{props.children}</SurfaceProvider>
		</PopoverContent>
	)
}

type Menu = 'pages' | 'settings'

export function MobileNav() {
	const location = useLocation()
	const { settings } = useContext(SettingsContext)
	// Open at one page: picking a page (a link, ⌘K, ←/→) closes the menu.
	const [openAt, setOpenAt] = createSignal<{ menu: Menu; path: string }>()
	const open = () =>
		openAt()?.path === location.pathname ? openAt()!.menu : undefined
	const setMenu = (menu: Menu, next: boolean) =>
		setOpenAt(
			next
				? { menu, path: location.pathname }
				: open() === menu
					? undefined
					: openAt(),
		)
	const [query, setQuery] = createSignal('')
	let viewport: HTMLDivElement | undefined
	let scroller: HTMLDivElement | undefined

	// The pill's own width, read from a copy of its content that never changes
	// shape: the width moves between it and the 48px circle, never to "auto".
	const [natural, setNatural] = createSignal<number>()
	let sizer: HTMLSpanElement | undefined
	onSettled(() => {
		if (!sizer) return
		const measure = () =>
			setNatural(Math.ceil(sizer!.getBoundingClientRect().width))
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(sizer)
		return () => observer.disconnect()
	})

	// The whole list opens on the page you are on, not at the top of a hundred
	// rows; what each keystroke finds starts at the top, under the field.
	createEffect(
		() => ({ shown: open() === 'pages', typed: query().trim() !== '' }),
		({ shown, typed }) => {
			if (!shown) return
			const frame = requestAnimationFrame(() => {
				if (!viewport) return
				if (typed) viewport.scrollTop = 0
				else
					viewport
						.querySelector('[aria-current="page"]')
						?.scrollIntoView({ block: 'center' })
			})
			return () => cancelAnimationFrame(frame)
		},
	)

	const corners = () => (settings().shape === 'pill' ? s.round : s.cornered)
	const name = () => pageName(location.pathname)
	const pagesOpen = () => open() === 'pages'
	const settingsOpen = () => open() === 'settings'

	return (
		<>
			<Show when={open()}>
				<div
					aria-hidden="true"
					onClick={() => setOpenAt(undefined)}
					{...stylex.props(s.catcher)}
				/>
			</Show>
			<div {...stylex.props(s.bar)}>
				<nav aria-label="Site" {...stylex.props(s.nav)}>
					<Popover
						open={pagesOpen()}
						onOpenChange={(next) => {
							setMenu('pages', next)
							if (!next) setQuery('')
						}}
					>
						<PopoverTrigger
							render={(trigger) => (
								<button
									{...trigger}
									type="button"
									aria-label={`${name()}, change page`}
									{...stylex.props(
										floatingMarker,
										s.floating,
										s.pill,
										pagesOpen() && s.pillOpen,
										corners(),
										natural() !== undefined &&
											s.width(pagesOpen() ? '48px' : `${natural()}px`),
									)}
								>
									<FloatingSurface held={pagesOpen()} />
									<span {...stylex.props(s.clip)}>
										<span
											ref={(el) => (sizer = el)}
											aria-hidden="true"
											{...stylex.props(s.sizer)}
										>
											<span>{name()}</span>
											<span {...stylex.props(s.sizerGlyph)} />
										</span>
										<span
											aria-hidden={pagesOpen() ? 'true' : undefined}
											{...stylex.props(
												s.named,
												s.swap,
												pagesOpen() ? [s.away, s.still] : s.shown,
												natural() !== undefined &&
													s.width(`min(${natural()}px, ${PILL_MAX_W})`),
											)}
										>
											<span {...stylex.props(s.name)}>{name()}</span>
											<IconChevronsUpDown {...stylex.props(s.chevrons)} />
										</span>
										<span
											aria-hidden={pagesOpen() ? undefined : 'true'}
											{...stylex.props(
												s.closeCell,
												s.swap,
												pagesOpen() ? s.shown : s.away,
											)}
										>
											<IconX {...stylex.props(s.glyph)} />
										</span>
									</span>
								</button>
							)}
						/>
						<BarMenu label="Pages" align="start">
							<div {...stylex.props(s.pages)}>
								{/* The field's own rule is the line the rows pass under. */}
								<label {...field.search(s.search)}>
									<IconSearch {...field.searchIcon()} />
									<input
										type="text"
										value={query()}
										onInput={(event) => setQuery(event.currentTarget.value)}
										placeholder="Search"
										aria-label="Search pages"
										autocomplete="off"
										onKeyDown={(event) => {
											if (event.key !== 'ArrowDown') return
											const first =
												scroller?.querySelector<HTMLElement>('a[href]')
											if (!first) return
											event.preventDefault()
											first.focus()
										}}
										{...field.searchInput(
											settings().size === 'compact'
												? s.searchLineCompact
												: s.searchLine,
										)}
									/>
								</label>
								<ScrollArea styles={[s.list, scrollFade.y]}>
									<ScrollAreaViewport
										ref={(el) => (viewport = el)}
										styles={s.listViewport}
									>
										<ScrollAreaContent
											ref={(el) => (scroller = el)}
											styles={s.listContent}
										>
											<RailNav
												query={query()}
												empty={
													<div data-empty="" {...field.empty(s.empty)}>
														Nothing matches.
													</div>
												}
											/>
										</ScrollAreaContent>
									</ScrollAreaViewport>
									<ScrollAreaScrollbar />
								</ScrollArea>
							</div>
						</BarMenu>
					</Popover>
				</nav>

				{/* "Make them yours", the right panel's settings on a small screen. */}
				<div {...stylex.props(s.side)}>
					<Popover
						open={settingsOpen()}
						onOpenChange={(next) => setMenu('settings', next)}
					>
						<PopoverTrigger
							render={(trigger) => (
								<button
									{...trigger}
									type="button"
									aria-label="Settings"
									{...stylex.props(
										floatingMarker,
										s.floating,
										s.square,
										corners(),
									)}
								>
									<FloatingSurface held={settingsOpen()} />
									<span {...stylex.props(s.cell)}>
										<span
											{...stylex.props(
												s.layer,
												s.swap,
												settingsOpen() ? s.away : s.shown,
											)}
										>
											<IconSlidersHorizontal {...stylex.props(s.glyph)} />
										</span>
										<span
											{...stylex.props(
												s.layer,
												s.swap,
												settingsOpen() ? s.shown : s.away,
											)}
										>
											<IconX {...stylex.props(s.glyph)} />
										</span>
									</span>
								</button>
							)}
						/>
						<BarMenu label="Settings" align="end" scope>
							<ScrollArea styles={scrollFade.y}>
								<ScrollAreaViewport styles={s.settingsViewport}>
									<ScrollAreaContent>
										<MobileSettings styles={s.settings} />
									</ScrollAreaContent>
								</ScrollAreaViewport>
								<ScrollAreaScrollbar />
							</ScrollArea>
						</BarMenu>
					</Popover>
				</div>
			</div>
		</>
	)
}
