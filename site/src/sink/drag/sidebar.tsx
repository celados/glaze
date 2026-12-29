import {
	IconEarth,
	IconImages,
	IconNotebookTabs,
	IconPanelLeft,
	IconPencilLine,
	IconPin,
} from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { SidebarParts } from './sidebar-plan'

const NAV = [
	{ label: 'All notes', icon: IconPencilLine, count: 24 },
	{ label: 'Field logs', icon: IconNotebookTabs, count: 9, active: true },
	{ label: 'Specimens', icon: IconImages, count: 31 },
	{ label: 'Site maps', icon: IconPin, count: 4 },
]

const COUNTS = [3, 4, 4, 6, 8, 7, 11, 12, 14]

function sidebarHint(
	shown: number,
	committed: number,
	landing: number | null,
	dragging: boolean,
	min: number,
) {
	if (landing === 0) return { text: 'Release to collapse', tone: 'fold' }
	if (landing)
		return {
			text: committed
				? `Release to rest at ${min} px`
				: `Release to open at ${min} px`,
			tone: 'open',
		}
	if (dragging) return { text: `${shown} px`, tone: 'size' }
	if (!committed) return { text: 'Drag the edge right to open', tone: 'idle' }
	return { text: 'Drag the edge, or press Enter on it', tone: 'idle' }
}

const canHover = '@media (hover: hover) and (pointer: fine)'
const folding = ':is([data-landing=collapsed] *)'
const collapsed = ':is([data-collapsed] *)'
const dragging = ':is([data-dragging] *)'

const s = stylex.create({
	fill: {
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		display: 'grid',
		minWidth: 0,
		minHeight: 0,
	},
	side: {
		position: 'relative',
		display: 'flex',
		minWidth: 0,
		minHeight: 0,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
		userSelect: 'none',
	},
	nav: {
		flex: 'none',
		display: 'flex',
		justifyContent: 'flex-end',
		width: 'var(--dg-side)',
		overflow: 'hidden',
		backgroundColor: colors.muted,
		filter: { default: null, [folding]: 'brightness(0.8) saturate(0.55)' },
		transitionProperty: { default: 'width, filter', [dragging]: 'filter' },
		transitionDuration: motion.slowDuration,
		transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
	},
	inner: {
		flex: 'none',
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 'max(var(--dg-side), var(--dg-side-min))',
		paddingBlock: 14,
		paddingInline: 10,
		boxSizing: 'border-box',
		filter: { default: null, [folding]: 'blur(2px)' },
		opacity: { default: 1, [folding]: 0.72 },
		transitionProperty: 'filter, opacity',
		transitionDuration: motion.moderateDuration,
	},
	space: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		margin: 0,
		paddingBlock: 2,
		paddingInline: 6,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
	},
	mark: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 28,
		height: 28,
		borderRadius: shape.button,
		backgroundColor: brand.accent,
		color: brand.accentForeground,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	item: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		height: 32,
		paddingInline: 8,
		borderRadius: shape.item,
		color: {
			default: colors.mutedForeground,
			':is([data-active])': colors.cardForeground,
		},
		backgroundColor: { default: null, ':is([data-active])': colors.card },
		boxShadow: {
			default: null,
			':is([data-active])': `0 0 0 1px ${colors.border}`,
		},
		fontSize: typography.fontSize4,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
	},
	itemIcon: {
		flex: 'none',
		color: {
			default: colors.mutedForeground,
			':is([data-active] *)': brand.accent,
		},
	},
	label: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	count: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		color: colors.mutedForeground,
	},
	handle: {
		position: 'relative',
		zIndex: 2,
		flex: 'none',
		width: 1,
		backgroundColor: colors.border,
		cursor: {
			default: 'col-resize',
			':is([data-edge=closed])': 'e-resize',
			':is([data-edge=max])': 'w-resize',
		},
		outline: 'none',
		'::before': {
			content: '""',
			position: 'absolute',
			insetBlock: 0,
			insetInline: -7,
		},
	},
	handleClosed: {
		'::before': { content: '""', insetInline: '0 -14px' },
	},
	grip: {
		position: 'absolute',
		top: '50%',
		left: { default: '50%', [collapsed]: 7 },
		width: 4,
		height: { default: 32, [dragging]: 44 },
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.mutedForeground,
			[dragging]: colors.cardForeground,
			':is(:focus-visible *)': brand.accent,
		},
		opacity: {
			default: 0,
			[collapsed]: 0.55,
			':is(:hover *)': { default: null, [canHover]: 1 },
			':is(:focus-visible *)': 1,
			[dragging]: 1,
		},
		outlineWidth: { default: 0, ':is(:focus-visible *)': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		translate: '-50% -50%',
		transitionProperty: 'opacity, background-color, height',
		transitionDuration: motion.moderateDuration,
	},
	main: {
		position: 'relative',
		flex: 1,
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
	},
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		flex: 'none',
		height: 48,
		paddingInline: 12,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	toggle: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 30,
		height: 30,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':is([aria-expanded=false])': colors.cardForeground,
		},
		cursor: 'pointer',
		outline: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 1,
	},
	crumb: {
		minWidth: 0,
		overflow: 'hidden',
		color: colors.mutedForeground,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
	},
	width: {
		flex: 'none',
		marginInlineStart: 'auto',
		paddingBlock: 5,
		paddingInline: 9,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
		whiteSpace: 'nowrap',
	},
	doc: {
		maxWidth: 460,
		paddingBlock: 20,
		paddingInline: 22,
		overflow: 'hidden',
	},
	meta: {
		margin: '0 0 8px',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	title: {
		margin: 0,
		fontSize: typography.fontSize8,
		lineHeight: 1.06,
		letterSpacing: '-0.012em',
		textWrap: 'balance',
	},
	text: {
		margin: '12px 0 0',
		color: colors.mutedForeground,
		fontSize: typography.fontSize5,
		lineHeight: 1.55,
		textWrap: 'pretty',
	},
	chart: { margin: '18px 0 0' },
	bars: {
		display: 'flex',
		alignItems: 'flex-end',
		gap: 6,
		height: 64,
		paddingBottom: 1,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	column: {
		flex: 1,
		maxWidth: 22,
		borderRadius: '4px 4px 1px 1px',
		backgroundColor: {
			default: `color-mix(in oklab, ${brand.accent} 32%, transparent)`,
			':last-child': brand.accent,
		},
	},
	height: (percent: string) => ({ height: percent }),
	caption: {
		marginTop: 8,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
	},
	hint: {
		position: 'absolute',
		left: '50%',
		bottom: 14,
		maxWidth: 'calc(100% - 28px)',
		width: 'max-content',
		margin: 0,
		paddingBlock: 7,
		paddingInline: 12,
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.muted,
			':is([data-tone=fold])': colors.cardForeground,
			':is([data-tone=open])': brand.accent,
		},
		color: {
			default: colors.mutedForeground,
			':is([data-tone=fold])': colors.card,
			':is([data-tone=open])': brand.accentForeground,
		},
		fontFamily: { default: null, ':is([data-tone=size])': font.mono },
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		textAlign: 'center',
		fontVariantNumeric: 'tabular-nums',
		translate: '-50% 0',
		transitionProperty: 'background-color, color',
		transitionDuration: motion.moderateDuration,
	},
})

/** Drag the edge to resize; below the minimum it eases shut, Enter folds and unfolds it. */
export default function SidebarDemo() {
	return (
		<div {...stylex.props(s.fill)}>
			<SidebarParts.Root {...stylex.props(s.side)}>
				{(state) => {
					const hint = () =>
						sidebarHint(
							state.shown,
							state.committed,
							state.landing,
							state.dragging,
							state.min,
						)
					return (
						<>
							<nav
								{...stylex.props(s.nav)}
								aria-label="Notebook"
								inert={
									state.committed === 0 && !state.dragging ? true : undefined
								}
							>
								<div {...stylex.props(s.inner)}>
									<p {...stylex.props(s.space)}>
										<span {...stylex.props(s.mark)} aria-hidden="true">
											<IconEarth size={16} />
										</span>
										Cove survey
									</p>
									<ul {...stylex.props(s.list)}>
										<For each={NAV}>
											{(nav) => {
												const Icon = dynamic(() => nav.icon)
												return (
													<li
														{...stylex.props(s.item)}
														data-active={nav.active ? '' : undefined}
													>
														<Icon
															size={16}
															aria-hidden="true"
															{...stylex.props(s.itemIcon)}
														/>
														<span {...stylex.props(s.label)}>{nav.label}</span>
														<span {...stylex.props(s.count)}>{nav.count}</span>
													</li>
												)
											}}
										</For>
									</ul>
								</div>
							</nav>
							<SidebarParts.Divider
								{...stylex.props(s.handle, state.shown === 0 && s.handleClosed)}
							>
								<span {...stylex.props(s.grip)} aria-hidden="true" />
							</SidebarParts.Divider>
							<section {...stylex.props(s.main)} aria-label="Note">
								<header {...stylex.props(s.bar)}>
									<SidebarParts.Toggle {...stylex.props(s.toggle)}>
										<IconPanelLeft size={16} aria-hidden="true" />
									</SidebarParts.Toggle>
									<span {...stylex.props(s.crumb)}>Field logs</span>
									<span {...stylex.props(s.width)}>
										{state.shown ? `${state.shown} px` : 'Hidden'}
									</span>
								</header>
								<article {...stylex.props(s.doc)}>
									<p {...stylex.props(s.meta)}>Nov 3 · Low tide 06:42</p>
									<h3 {...stylex.props(s.title)}>Ochre sea stars return</h3>
									<p {...stylex.props(s.text)}>
										Fourteen adults on the north ledge of transect B, up from
										three in March. Most sit just under the kelp line, out of
										the afternoon sun.
									</p>
									<figure {...stylex.props(s.chart)}>
										<span {...stylex.props(s.bars)} aria-hidden="true">
											<For each={COUNTS}>
												{(count) => (
													<span
														{...stylex.props(
															s.column,
															s.height(`${(count / 14) * 100}%`),
														)}
													/>
												)}
											</For>
										</span>
										<figcaption {...stylex.props(s.caption)}>
											Adults counted, March to November
										</figcaption>
									</figure>
								</article>
								<p
									{...stylex.props(s.hint)}
									data-tone={hint().tone}
									aria-live="polite"
								>
									{hint().text}
								</p>
							</section>
						</>
					)
				}}
			</SidebarParts.Root>
		</div>
	)
}
