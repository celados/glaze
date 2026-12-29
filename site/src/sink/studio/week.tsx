import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import {
	danger,
	info,
	success,
	warning,
} from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, onSettled, Show } from 'solid-js'

import { clock } from './helpers'
import { dayLong, HOUR_PX, W_END, W_START, WEEK, WeekParts } from './week-plan'

const HOURS = Array.from(
	{ length: (W_END - W_START) / 60 - 1 },
	(_, i) => 9 + i,
)

const short = ':is([data-short] *)'

const s = stylex.create({
	week: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		userSelect: 'none',
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minWidth: 0,
		minHeight: 0,
	},
	head: {
		display: 'flex',
		flex: 'none',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 12,
	},
	range: {
		fontSize: typography.fontSize7,
		lineHeight: 1.2,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	rangeDays: { color: colors.mutedForeground },
	hint: {
		minWidth: 0,
		overflow: 'hidden',
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	scroll: {
		flex: 1,
		minHeight: 0,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
		display: 'flex',
		flexDirection: 'column',
	},
	scrollViewport: {
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		height: 'auto',
		overscrollBehavior: 'contain',
	},
	cols3: { gridTemplateColumns: '44px repeat(3, minmax(0, 1fr))' },
	cols5: { gridTemplateColumns: '44px repeat(5, minmax(0, 1fr))' },
	days: {
		position: 'sticky',
		top: 0,
		zIndex: 3,
		display: 'grid',
		alignItems: 'center',
		height: 26,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		backgroundColor: `color-mix(in oklab, ${colors.card} 92%, transparent)`,
		backdropFilter: 'blur(8px)',
	},
	day: {
		paddingInlineStart: 8,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
	date: {
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
	body: { position: 'relative', display: 'grid' },
	hours: { position: 'relative' },
	hour: {
		position: 'absolute',
		right: 8,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		color: colors.mutedForeground,
		translate: '0 -50%',
	},
	track: {
		height: 360,
		borderInlineStartWidth: 1,
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: colors.border,
		backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 35px, ${colors.border} 35px 36px)`,
		cursor: 'cell',
	},
	ghost: {
		position: 'absolute',
		insetInline: 3,
		paddingBlock: 4,
		paddingInline: 6,
		borderWidth: 1.5,
		borderStyle: 'dashed',
		borderColor: `color-mix(in oklab, ${brand.accent} 55%, transparent)`,
		borderRadius: shape.small,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 6%, transparent)`,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: brand.accent,
		pointerEvents: 'none',
	},
	plan: {
		containerType: 'inline-size',
		display: 'flex',
		flexDirection: 'column',
		gap: 1,
		paddingBlock: { default: 3, ':is([data-short])': 1 },
		paddingInlineStart: 9,
		paddingInlineEnd: 6,
		overflow: 'hidden',
		boxSizing: 'border-box',
		borderWidth: 1.5,
		borderStyle: 'solid',
		borderColor: colors.card,
		borderRadius: shape.item,
		backgroundColor: `color-mix(in oklab, var(--plan-hue) 16%, ${colors.card})`,
		boxShadow: {
			default: 'inset 3px 0 0 var(--plan-hue)',
			':is([data-dragging], [data-resizing], [data-drawing])': `inset 3px 0 0 var(--plan-hue), 0 10px 22px -8px ${colors.scrim}`,
		},
		color: `color-mix(in oklab, var(--plan-hue) 45%, ${colors.cardForeground})`,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		cursor: {
			default: 'grab',
			':is([data-dragging], [data-resizing], [data-drawing])': 'grabbing',
		},
		zIndex: {
			default: null,
			':is([data-dragging], [data-resizing], [data-drawing])': 2,
			':focus-visible': 2,
		},
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 0,
		transitionProperty: 'box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	success: { '--plan-hue': success.primary },
	info: { '--plan-hue': info.primary },
	warning: { '--plan-hue': warning.primary },
	danger: { '--plan-hue': danger.primary },
	brand: { '--plan-hue': brand.accent },
	planTitle: {
		overflow: 'hidden',
		fontVariationSettings: font.semibold,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	planTime: {
		display: {
			default: null,
			[short]: 'none',
			'@container (max-width: 72px)': 'none',
		},
		overflow: 'hidden',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		opacity: 0.8,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	edge: {
		position: 'absolute',
		insetInline: 0,
		height: 6,
		cursor: 'ns-resize',
	},
	edgeStart: { top: 0 },
	edgeEnd: { bottom: 0 },
})

/** Each event's hue picks a Glaze status color, so the week reads in the tile's theme. */
const hues: Record<
	number,
	'success' | 'info' | 'warning' | 'danger' | 'brand'
> = {
	150: 'success',
	255: 'info',
	40: 'warning',
	300: 'brand',
	200: 'info',
	20: 'danger',
	85: 'warning',
}

/** Drag on a day to draw, drag a block to move, drag an edge to stretch; arrows move, Shift + arrows resize. */
export default function WeekSpans() {
	let scroller: HTMLDivElement | undefined
	onSettled(() => {
		if (scroller) scroller.scrollTop = HOUR_PX - 12
	})
	return (
		<WeekParts.Root {...stylex.attrs(s.week)}>
			{(state) => (
				<>
					<header {...stylex.attrs(s.head)}>
						<span {...stylex.attrs(s.range)}>
							November{' '}
							<span {...stylex.attrs(s.rangeDays)}>
								2 – {WEEK[state.days - 1].date}
							</span>
						</span>
						<span {...stylex.attrs(s.hint)}>
							{state.hover
								? `${dayLong(state.hover.track)} ${clock(state.hover.at)}`
								: 'Drag on a day to add'}
						</span>
					</header>
					<ScrollArea styles={s.scroll}>
						<ScrollAreaViewport ref={scroller} styles={s.scrollViewport}>
							<ScrollAreaContent>
								<div
									{...stylex.attrs(
										s.days,
										state.days === 3 ? s.cols3 : s.cols5,
									)}
									aria-hidden="true"
								>
									<span />
									<For each={WEEK.slice(0, state.days)}>
										{(day) => (
											<span {...stylex.attrs(s.day)}>
												{day.name} <b {...stylex.attrs(s.date)}>{day.date}</b>
											</span>
										)}
									</For>
								</div>
								<div
									{...stylex.attrs(
										s.body,
										state.days === 3 ? s.cols3 : s.cols5,
									)}
								>
									<div {...stylex.attrs(s.hours)} aria-hidden="true">
										<For each={HOURS}>
											{(hour) => (
												<span
													{...stylex.attrs(s.hour)}
													style={{
														top: `${(hour * 60 - W_START) * (HOUR_PX / 60)}px`,
													}}
												>
													{hour}:00
												</span>
											)}
										</For>
									</div>
									<For each={WEEK.slice(0, state.days)}>
										{(day) => (
											<WeekParts.Day value={day.key} {...stylex.attrs(s.track)}>
												<Show
													when={state.hover?.track === day.key && state.hover}
												>
													{(hover) => (
														<span
															{...stylex.attrs(s.ghost)}
															aria-hidden="true"
															style={{
																top: `${((hover().at - W_START) / (W_END - W_START)) * 100}%`,
																height: `${(60 / (W_END - W_START)) * 100}%`,
															}}
														>
															{clock(hover().at)}
														</span>
													)}
												</Show>
												<For
													each={state.plans.filter(
														(plan) => plan.track === day.key,
													)}
													keyed={(plan) => plan.id}
												>
													{(plan) => (
														<WeekParts.Plan
															value={plan().id}
															{...stylex.attrs(
																s.plan,
																s[hues[plan().hue] ?? 'brand'],
															)}
														>
															<span
																data-span-edge="start"
																{...stylex.attrs(s.edge, s.edgeStart)}
															/>
															<span {...stylex.attrs(s.planTitle)}>
																{plan().title}
															</span>
															<span {...stylex.attrs(s.planTime)}>
																{clock(plan().start)}–{clock(plan().end)}
															</span>
															<span
																data-span-edge="end"
																{...stylex.attrs(s.edge, s.edgeEnd)}
															/>
														</WeekParts.Plan>
													)}
												</For>
											</WeekParts.Day>
										)}
									</For>
								</div>
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				</>
			)}
		</WeekParts.Root>
	)
}
