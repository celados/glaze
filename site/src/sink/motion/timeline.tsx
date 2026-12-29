import { IconPlus } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { CLOSE, OPEN, ROOMS, TimelineParts } from './timeline-plan'

const HOURS = Array.from({ length: (CLOSE - OPEN) / 60 + 1 }, (_, i) => 9 + i)

const narrow = '@container (max-width: 460px)'
const busy = ':is([data-dragging], [data-resizing], [data-drawing])'

const s = stylex.create({
	timeline: {
		containerType: 'inline-size',
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		width: '100%',
	},
	// The room column's width, shared by the hours, rows and footer.
	room: { '--room': { default: '84px', [narrow]: '72px' } },
	hours: {
		position: 'relative',
		height: 14,
		marginInlineStart: 'var(--room)',
		marginInlineEnd: 8,
	},
	hour: {
		position: 'absolute',
		top: 0,
		translate: '-50% 0',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.2,
		color: colors.mutedForeground,
	},
	row: { display: 'flex', alignItems: 'center' },
	roomName: {
		flex: 'none',
		width: 'var(--room)',
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	track: {
		position: 'relative',
		flex: 1,
		height: 40,
		marginInlineEnd: 8,
		borderRadius: shape.item,
		backgroundColor: colors.muted,
		backgroundImage: `linear-gradient(90deg, ${colors.border} 1px, transparent 1px)`,
		backgroundSize: 'calc(100% / 8) 100%',
		cursor: 'crosshair',
		touchAction: 'none',
		userSelect: 'none',
	},
	booking: {
		top: 4,
		bottom: 4,
		display: 'flex',
		alignItems: 'center',
		minWidth: 0,
		overflow: 'hidden',
		borderRadius: shape.small,
		backgroundColor: colors.cardForeground,
		color: colors.card,
		cursor: { default: 'grab', [busy]: 'grabbing' },
		zIndex: { default: null, [busy]: 1 },
		boxShadow: { default: null, [busy]: `0 8px 16px -6px ${colors.scrim}` },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	hold: {
		backgroundColor: {
			default: brand.accent,
			':is([data-drawing])': `color-mix(in oklab, ${brand.accent} 70%, transparent)`,
		},
		color: brand.accentForeground,
	},
	title: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		paddingInline: { default: 10, [narrow]: 6 },
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	edge: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		display: 'flex',
		justifyContent: 'center',
		paddingTop: 12,
		boxSizing: 'border-box',
		width: 8,
		cursor: 'ew-resize',
	},
	start: { left: 0 },
	end: { right: 0 },
	grip: {
		display: { default: 'block', [narrow]: 'none' },
		width: 2,
		height: 12,
		borderRadius: 2,
		backgroundColor: 'currentColor',
		opacity: 0.4,
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		marginTop: 4,
		paddingInlineStart: 'var(--room)',
		paddingInlineEnd: 8,
	},
	free: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
})

/** Draw a booking on an empty track, drag one to move it, drag its edges to stretch it; Add hold finds the next free hour. */
export default function Timeline() {
	return (
		<TimelineParts.Root {...stylex.attrs(s.timeline)}>
			{(state) => (
				<>
					<div {...stylex.attrs(s.room, s.hours)} aria-hidden="true">
						<For each={HOURS}>
							{(hour, i) => (
								<span
									{...stylex.attrs(s.hour)}
									style={{ left: `${(i() / (HOURS.length - 1)) * 100}%` }}
								>
									{hour}
								</span>
							)}
						</For>
					</div>
					<For each={Object.entries(ROOMS)}>
						{([track, name]) => (
							<div {...stylex.attrs(s.room, s.row)}>
								<span {...stylex.attrs(s.roomName)}>{name}</span>
								<TimelineParts.Track value={track} {...stylex.attrs(s.track)}>
									<For
										each={state.spans.filter((b) => b.track === track)}
										keyed={(b) => b.id}
									>
										{(b) => (
											<TimelineParts.Booking
												value={b().id}
												data-hold={b().title === 'Hold' ? '' : undefined}
												{...stylex.attrs(
													s.booking,
													b().title === 'Hold' && s.hold,
												)}
											>
												<span
													data-span-edge="start"
													{...stylex.attrs(s.edge, s.start)}
												>
													<span {...stylex.attrs(s.grip)} />
												</span>
												<span {...stylex.attrs(s.title)}>{b().title}</span>
												<span
													data-span-edge="end"
													{...stylex.attrs(s.edge, s.end)}
												>
													<span {...stylex.attrs(s.grip)} />
												</span>
											</TimelineParts.Booking>
										)}
									</For>
								</TimelineParts.Track>
							</div>
						)}
					</For>
					<div {...stylex.attrs(s.room, s.foot)}>
						<span {...stylex.attrs(s.free)}>
							{state.free ? `Next free hour: ${state.free}` : 'Fully booked'}
						</span>
						<TimelineParts.Add
							{...button({
								variant: 'secondary',
								size: 'compact',
								leadingIcon: true,
							})}
						>
							<IconPlus aria-hidden="true" {...buttonStyle().icon()} />
							Add hold
						</TimelineParts.Add>
					</div>
				</>
			)}
		</TimelineParts.Root>
	)
}
