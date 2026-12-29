import { Button } from '@celados/glaze/button'
import {
	IconMoreVertical,
	IconPanelLeft,
	IconPause,
	IconPlay,
} from '@celados/glaze/icons'
import { prefersReducedMotion } from '@celados/glaze/springs'
import { surfaceStyleList } from '@celados/glaze/stylex/surface'
import { useSurface } from '@celados/glaze/surface'
import { colors, font, shape } from '@celados/glaze/tokens.stylex'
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
	sidebarAiWorkspace,
	sidebarRailCaptions,
	sidebarRailGroups,
	sidebarRailHoverTargets,
	sidebarRailPhaseMs,
	sidebarRailPhases,
	type SidebarDocsIcon,
} from './demo-data'
import { icons } from './demo-parts'

// No icon rail version? The pattern has no icon-only collapse on FF's page, on
// purpose: an icon rail makes you quiz tooltips one glyph at a time, and
// section labels, nesting and actions have nowhere to go. A scripted
// comparison: the rail on the left, the peek on the right.

const rail = stylex.create({
	// FF's flex-col items-center, sm:flex-row sm:items-start: stacked on a phone.
	row: {
		display: 'flex',
		width: '100%',
		flexDirection: { default: 'column', '@media (min-width: 640px)': 'row' },
		alignItems: {
			default: 'center',
			'@media (min-width: 640px)': 'flex-start',
		},
		justifyContent: 'center',
		gap: 24,
		fontFamily: font.sans,
		color: colors.foreground,
	},
	column: {
		display: 'flex',
		width: '100%',
		minWidth: 0,
		maxWidth: 340,
		flexDirection: 'column',
		gap: 8,
	},
	panel: {
		position: 'relative',
		zIndex: 20,
		height: 320,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
		borderRadius: shape.container,
	},
	strip: {
		position: 'absolute',
		insetBlock: 0,
		left: 0,
		display: 'flex',
		width: 44,
		flexDirection: 'column',
		alignItems: 'center',
		gap: 4,
		borderRightWidth: 1,
		borderRightStyle: 'solid',
		borderRightColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
		paddingTop: 8,
	},
	stripTile: {
		display: 'flex',
		width: 24,
		height: 24,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 4,
		borderRadius: shape.small,
		backgroundColor: colors.foreground,
		color: colors.background,
		// FF's text-[11px] leading-3.5.
		fontSize: 11,
		lineHeight: '14px',
		fontVariationSettings: font.semibold,
	},
	divider: {
		marginBlock: 4,
		height: 1,
		width: 24,
		backgroundColor: colors.border,
	},
	glyph: {
		display: 'flex',
		width: 32,
		height: 32,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 8,
		transitionProperty: 'background-color, color',
		transitionDuration: '80ms',
	},
	glyphIdle: { color: colors.mutedForeground },
	glyphHover: { backgroundColor: colors.hover, color: colors.foreground },
	tipIn: {
		animationName: stylex.keyframes({
			from: { opacity: 0, transform: 'translateX(-4px)' },
			to: { opacity: 1, transform: 'translateX(0)' },
		}),
		animationDuration: '160ms',
		animationFillMode: 'both',
	},
	tooltip: {
		position: 'absolute',
		zIndex: 20,
		borderRadius: 6,
		backgroundColor: colors.foreground,
		paddingInline: 8,
		paddingBlock: 4,
		fontSize: 11,
		lineHeight: 1,
		color: colors.background,
	},
	cursor: {
		position: 'absolute',
		left: 0,
		top: 0,
		zIndex: 30,
		pointerEvents: 'none',
		transitionProperty: 'transform',
		transitionDuration: '240ms',
		transitionTimingFunction: 'cubic-bezier(0.2, 0, 0, 1)',
	},
	cursorShape: { fill: colors.foreground, stroke: colors.background },
	triggerBox: {
		display: 'flex',
		alignItems: 'flex-start',
		paddingLeft: 14,
		paddingTop: 14,
	},
	trigger: {
		display: 'flex',
		width: 28,
		height: 28,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 6,
		transitionProperty: 'background-color, color',
		transitionDuration: '80ms',
	},
	card: {
		position: 'absolute',
		insetBlock: 8,
		left: 8,
		zIndex: 10,
		display: 'flex',
		width: 176,
		flexDirection: 'column',
		gap: 2,
		overflow: 'hidden',
		padding: 8,
		borderRadius: shape.container,
		transitionProperty: 'transform',
		transitionDuration: '160ms',
		transitionTimingFunction: 'cubic-bezier(0.2, 0, 0, 1)',
	},
	cardOut: { transform: 'translateX(-108%)' },
	cardIn: { transform: 'translateX(0)' },
	cardHead: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingInline: 4,
		paddingBottom: 4,
		paddingTop: 2,
	},
	cardTile: {
		display: 'flex',
		width: 20,
		height: 20,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: shape.small,
		backgroundColor: colors.foreground,
		color: colors.background,
		fontSize: 10,
		fontVariationSettings: font.semibold,
	},
	cardName: {
		fontSize: 12,
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	cardLabel: {
		display: 'flex',
		height: 32,
		flexShrink: 0,
		alignItems: 'center',
		paddingInline: 8,
		fontSize: 12,
		color: `color-mix(in oklab, ${colors.mutedForeground} 70%, transparent)`,
	},
	cardRow: {
		display: 'flex',
		height: 28,
		flexShrink: 0,
		alignItems: 'center',
		gap: 8,
		paddingInline: 8,
		borderRadius: 8,
	},
	cardRowActive: { backgroundColor: colors.active },
	cardIcon: { color: colors.mutedForeground },
	cardText: { fontSize: 12, color: colors.foreground },
	cardMore: { marginLeft: 'auto', color: colors.mutedForeground },
	// FF's text-site-caption: 12px on a 16px line.
	caption: {
		textAlign: 'center',
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
})

/**
 * Geometry the cursors aim at: the rail's size-8 icons start at y=56 in a gap-1
 * column; the divider between groups pushes the second group down 13px.
 */
const railIconCenterY = (index: number) =>
	index < 3 ? 56 + 36 * index : 177 + 36 * (index - 3)

function FakeCursor(props: { x: number; y: number }) {
	return (
		<span
			aria-hidden="true"
			{...stylex.attrs(rail.cursor)}
			style={`transform:translate(${props.x}px,${props.y}px)`}
		>
			<svg width="18" height="18" viewBox="0 0 24 24">
				<path
					d="m4 4 7.07 17 2.51-7.39L21 11.07z"
					stroke-width="1.5"
					stroke-linejoin="round"
					{...stylex.attrs(rail.cursorShape)}
				/>
			</svg>
		</span>
	)
}

/**
 * One clock drives both panels so the contrast is the point: while the left
 * cursor still quizzes tooltips one icon at a time, the right cursor's single
 * hover already brought the whole sidebar back. The loop runs while the
 * comparison is on screen; reduced motion holds the frame that tells the
 * story.
 */
/**
 * The comparison: an icon rail and a peeking sidebar, run by scripted
 * cursors. On the site the frame's play / pause button sets `paused` (FF's
 * playbackButton); the loop pauses in place.
 */
export default function IconRailVsPeek(props: { paused?: boolean }) {
	// Read after mount: the server cannot know the preference, so the first
	// client render matches its markup and reduced motion applies after it.
	const [reduced, setReduced] = createSignal(false)
	onSettled(() => {
		setReduced(prefersReducedMotion())
	})
	const floatingLevel = Math.min(useSurface() + 1, 8)
	const [phase, setPhase] =
		createSignal<(typeof sidebarRailPhases)[number]>('rest')
	const [inView, setInView] = createSignal(false)
	const [container, setContainer] = createSignal<HTMLElement | undefined>()
	createEffect(container, (element) => {
		if (!element) return
		const observer = new IntersectionObserver(
			([entry]) => setInView(entry!.isIntersecting),
			{ threshold: 0.35 },
		)
		observer.observe(element)
		return () => observer.disconnect()
	})
	// Pausing clears the timer and holds the current phase; resuming picks the
	// loop back up from it.
	createEffect(
		() => inView() && !reduced() && !props.paused,
		(run) => {
			if (!run) return
			let index = sidebarRailPhases.indexOf(untrack(phase))
			let timer: ReturnType<typeof setTimeout>
			const step = () => {
				const current = sidebarRailPhases[index]!
				setPhase(current)
				timer = setTimeout(() => {
					index = (index + 1) % sidebarRailPhases.length
					step()
				}, sidebarRailPhaseMs[current])
			}
			step()
			return () => clearTimeout(timer)
		},
	)
	// Reduced motion holds a tooltip mid-quiz on the left, the peek open on the
	// right, with no cursors.
	const effective = () => (reduced() ? 'hover-1' : phase())
	const hoverIndex = () => {
		const current = effective()
		return current.startsWith('hover-')
			? sidebarRailHoverTargets[Number(current.slice('hover-'.length))]
			: null
	}
	const engaged = () => hoverIndex() !== null
	const railItems: { icon: SidebarDocsIcon; label: string }[] =
		sidebarRailGroups.flatMap((group) => [...group.items])
	return (
		<div
			ref={(element: HTMLDivElement) => setContainer(element)}
			{...stylex.attrs(rail.row)}
		>
			<div {...stylex.attrs(rail.column)}>
				<div {...stylex.attrs(rail.panel)}>
					<div {...stylex.attrs(rail.strip)}>
						<span aria-hidden="true" {...stylex.attrs(rail.stripTile)}>
							A
						</span>
						<For each={sidebarRailGroups}>
							{(group, g) => (
								<>
									{/* The section label has no icon to shrink to: all that is
									    left of it is this line. */}
									<Show when={g() > 0}>
										<span aria-hidden="true" {...stylex.attrs(rail.divider)} />
									</Show>
									<For each={group.items}>
										{(item, i) => {
											const Glyph = icons[item.icon]
											return (
												<span
													{...stylex.attrs(
														rail.glyph,
														hoverIndex() === g() * 3 + i()
															? rail.glyphHover
															: rail.glyphIdle,
													)}
												>
													<Glyph size={16} strokeWidth={1.5} />
												</span>
											)
										}}
									</For>
								</>
							)}
						</For>
					</div>
					{/* The tooltip arrives late on purpose: the hover-and-wait IS the cost. */}
					<Show
						when={hoverIndex() === null ? null : { index: hoverIndex()! }}
						keyed
					>
						{(target) => (
							<span
								{...stylex.attrs(rail.tooltip, rail.tipIn)}
								style={`left:52px;top:${railIconCenterY(target.index) - 10}px;animation-delay:${reduced() ? 0 : 500}ms`}
							>
								{railItems[target.index]!.label}
							</span>
						)}
					</Show>
					<Show when={!reduced()}>
						<FakeCursor
							x={hoverIndex() !== null ? 20 : 210}
							y={
								hoverIndex() !== null ? railIconCenterY(hoverIndex()!) + 2 : 260
							}
						/>
					</Show>
				</div>
				<span {...stylex.attrs(rail.caption)}>
					<span aria-hidden="true">❌</span> {sidebarRailCaptions.rail}
				</span>
			</div>

			<div {...stylex.attrs(rail.column)}>
				<div {...stylex.attrs(rail.panel)}>
					{/* All the chrome a collapsed sidebar leaves behind: the trigger,
					    inset 14px into the corner. */}
					<div {...stylex.attrs(rail.triggerBox)}>
						<span
							{...stylex.attrs(
								rail.trigger,
								effective() === 'hover-0' ? rail.glyphHover : rail.glyphIdle,
							)}
						>
							<IconPanelLeft size={16} strokeWidth={1.5} />
						</span>
					</div>
					{/* The peek card wears the real overlay treatment: one surface above
					    the substrate, overlay shadow, no border. */}
					<div
						{...stylex.attrs(
							rail.card,
							...surfaceStyleList({ level: floatingLevel, shadow: 3 }),
							engaged() ? rail.cardIn : rail.cardOut,
						)}
					>
						<div {...stylex.attrs(rail.cardHead)}>
							<span {...stylex.attrs(rail.cardTile)}>A</span>
							<span {...stylex.attrs(rail.cardName)}>{sidebarAiWorkspace}</span>
						</div>
						{/* The same six items, with the structure the rail dropped. */}
						<For each={sidebarRailGroups}>
							{(group, g) => (
								<>
									<span {...stylex.attrs(rail.cardLabel)}>{group.label}</span>
									<For each={group.items}>
										{(item, i) => {
											const Glyph = icons[item.icon]
											const active = () => g() === 0 && i() === 0
											return (
												<div
													{...stylex.attrs(
														rail.cardRow,
														active() && rail.cardRowActive,
													)}
												>
													<span {...stylex.attrs(rail.cardIcon)}>
														<Glyph size={14} strokeWidth={1.5} />
													</span>
													<span {...stylex.attrs(rail.cardText)}>
														{item.label}
													</span>
													{/* The active row keeps its menu action visible: one
													    more thing the rail has no room for. */}
													<Show when={active()}>
														<span {...stylex.attrs(rail.cardMore)}>
															<IconMoreVertical size={14} strokeWidth={1.5} />
														</span>
													</Show>
												</div>
											)
										}}
									</For>
								</>
							)}
						</For>
					</div>
					<Show when={!reduced()}>
						<FakeCursor
							x={effective() === 'hover-0' ? 26 : engaged() ? 72 : 210}
							y={effective() === 'hover-0' ? 26 : engaged() ? 90 : 260}
						/>
					</Show>
				</div>
				<span {...stylex.attrs(rail.caption)}>
					<span aria-hidden="true">✅</span> {sidebarRailCaptions.peek}
				</span>
			</div>
		</div>
	)
}

const controls = stylex.create({
	stage: {
		display: 'flex',
		width: '100%',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
	},
	// Outside the site's frame (a story) the play / pause button is a row of
	// its own above the comparison, at the end.
	playback: { alignSelf: 'flex-end' },
})

/** The comparison with its own play / pause control, for a story. */
export function IconRailVsPeekDemo() {
	const [paused, setPaused] = createSignal(false)
	return (
		<div {...stylex.attrs(controls.stage)}>
			<Button
				variant="ghost"
				leadingIcon={paused() ? IconPlay : IconPause}
				aria-label={paused() ? 'Play' : 'Pause'}
				aria-pressed={paused() ? 'true' : 'false'}
				onClick={() => setPaused((value) => !value)}
				styles={controls.playback}
			/>
			<IconRailVsPeek paused={paused()} />
		</div>
	)
}
