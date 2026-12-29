import { IconCalendar } from '@celados/glaze/icons'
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

import { clock, DAY_END, DAY_START, DayParts } from './day-plan'

const HOURS = Array.from(
	{ length: (DAY_END - DAY_START) / 60 },
	(_, i) => 8 + i,
)

const short = ':is([data-short] *)'
const lifted = ':is([data-dragging] *, [data-resizing] *)'

const s = stylex.create({
	cal: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minHeight: 0,
	},
	head: { display: 'flex', alignItems: 'baseline', gap: 8 },
	headIcon: { alignSelf: 'center', color: brand.accent },
	name: {
		fontSize: typography.fontSize8,
		lineHeight: 1.1,
		fontVariationSettings: font.semibold,
	},
	date: {
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	body: {
		position: 'relative',
		display: 'flex',
		flex: 1,
		minHeight: 0,
		paddingBlock: 6,
	},
	hours: { position: 'relative', flex: 'none', width: 44 },
	hour: {
		position: 'absolute',
		left: 0,
		translate: '0 -50%',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		color: colors.mutedForeground,
	},
	track: {
		position: 'relative',
		flex: 1,
		borderRadius: shape.container,
		backgroundColor: colors.background,
		backgroundImage: `linear-gradient(${colors.border} 1px, transparent 1px)`,
		backgroundSize: '100% calc(100% / 11)',
		boxShadow: `0 0 0 1px ${colors.border}`,
		cursor: 'crosshair',
		touchAction: 'none',
		userSelect: 'none',
	},
	plan: {
		paddingBlock: 1,
		paddingInline: 2,
		minHeight: 0,
		cursor: {
			default: 'grab',
			':is([data-dragging], [data-resizing], [data-drawing])': 'grabbing',
		},
		zIndex: {
			default: null,
			':is([data-dragging], [data-resizing], [data-drawing])': 2,
		},
		outline: 'none',
	},
	planBody: {
		display: 'flex',
		flexDirection: { default: 'column', [short]: 'row' },
		alignItems: { default: null, [short]: 'center' },
		gap: { default: 1, [short]: 6 },
		height: '100%',
		overflow: 'hidden',
		boxSizing: 'border-box',
		paddingBlock: { default: 4, [short]: 0 },
		paddingInline: 8,
		borderInlineStartWidth: 3,
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: brand.accent,
		borderRadius: shape.small,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 16%, ${colors.card})`,
		color: colors.cardForeground,
		boxShadow: { default: null, [lifted]: `0 10px 20px -8px ${colors.scrim}` },
		outlineWidth: { default: 0, ':is(:focus-visible *)': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 1,
		transitionProperty: 'box-shadow',
		transitionDuration: motion.fastDuration,
	},
	planNew: { backgroundColor: brand.accent, color: brand.accentForeground },
	planTitle: {
		overflow: 'hidden',
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	planTime: {
		overflow: 'hidden',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		opacity: 0.75,
		whiteSpace: 'nowrap',
	},
	edge: {
		position: 'absolute',
		insetInline: 8,
		bottom: 0,
		height: 8,
		cursor: 'ns-resize',
	},
})

/** Drag to move, drag the bottom edge to resize, drag the empty track to draw; arrows move, Shift + arrows resize. */
export default function DayCalendar() {
	return (
		<DayParts.Root {...stylex.attrs(s.cal)}>
			{(state) => (
				<>
					<header {...stylex.attrs(s.head)}>
						<IconCalendar
							size={16}
							aria-hidden="true"
							{...stylex.attrs(s.headIcon)}
						/>
						<span {...stylex.attrs(s.name)}>Thursday</span>
						<span {...stylex.attrs(s.date)}>Nov 5</span>
					</header>
					<div {...stylex.attrs(s.body)}>
						<div {...stylex.attrs(s.hours)} aria-hidden="true">
							<For each={HOURS}>
								{(hour) => (
									<span
										{...stylex.attrs(s.hour)}
										style={{
											top: `${((hour * 60 - DAY_START) / (DAY_END - DAY_START)) * 100}%`,
										}}
									>
										{hour}:00
									</span>
								)}
							</For>
						</div>
						<DayParts.Track {...stylex.attrs(s.track)}>
							<For each={state.plans} keyed={(plan) => plan.id}>
								{(plan) => (
									<DayParts.Plan
										value={plan().id}
										{...stylex.attrs(s.plan)}
										data-new={plan().title === 'New event' ? '' : undefined}
									>
										<span
											{...stylex.attrs(
												s.planBody,
												plan().title === 'New event' && s.planNew,
											)}
										>
											<span {...stylex.attrs(s.planTitle)}>{plan().title}</span>
											<span {...stylex.attrs(s.planTime)}>
												{clock(plan().start)}–{clock(plan().end)}
											</span>
										</span>
										<span data-span-edge="end" {...stylex.attrs(s.edge)} />
									</DayParts.Plan>
								)}
							</For>
						</DayParts.Track>
					</div>
				</>
			)}
		</DayParts.Root>
	)
}
