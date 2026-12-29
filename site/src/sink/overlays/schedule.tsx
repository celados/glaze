import { IconCalendar, IconGitPullRequest } from '@celados/glaze/icons'
// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §7
// `Schedule` (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0): a popover with an arrow
// and a small form. Glaze's styled `PopoverContent` scrolls its body inside the
// panel and has no arrow (decisions: no styled `PopoverArrow` until a design
// exists), so the panel here is UI SDK's content and arrow on Glaze's popover
// look, with the arrow outside an unclipped panel.
import {
	Popover,
	PopoverClose,
	PopoverDescription,
	PopoverTrigger,
} from '@celados/glaze/popover'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { popoverStyle } from '@celados/glaze/stylex/popover'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	PopoverArrow,
	PopoverContent,
	PopoverTitle,
} from '@ui-sdk/solid/popover'
import { createSignal, For } from 'solid-js'

const releaseSlots = [
	{ id: 'tonight', day: 'Tonight', time: '22:00' },
	{ id: 'tomorrow', day: 'Tomorrow', time: '07:30' },
	{ id: 'monday', day: 'Monday', time: '10:00' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		width: '100%',
		maxWidth: 240,
	},
	tag: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		margin: 0,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	tagIcon: { color: brand.accent },
	version: {
		marginBlock: '6px 0',
		marginInline: 0,
		fontSize: 50,
		lineHeight: 1,
		letterSpacing: typography.letterSpacing9,
		color: colors.cardForeground,
	},
	meta: {
		marginBlock: '6px 16px',
		marginInline: 0,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	// Glaze's panel clips (`overflow: hidden`) for its scrolling body; this one
	// has no scroller, and the arrow stands outside it.
	panel: {
		width: 250,
		overflow: 'visible',
		padding: 16,
		gap: 0,
	},
	arrow: {
		position: 'absolute',
		width: 12,
		height: 12,
		boxSizing: 'border-box',
		backgroundColor: 'inherit',
		borderColor: colors.border,
		borderStyle: 'solid',
		borderWidth: 0,
		rotate: '45deg',
		top: { default: null, ':is([data-side="bottom"])': -6 },
		bottom: { default: null, ':is([data-side="top"])': -6 },
		left: { default: null, ':is([data-side="right"])': -6 },
		right: { default: null, ':is([data-side="left"])': -6 },
		borderTopWidth: {
			default: 0,
			':is([data-side="bottom"], [data-side="right"])': 1,
		},
		borderLeftWidth: {
			default: 0,
			':is([data-side="bottom"], [data-side="right"])': 1,
		},
		borderBottomWidth: {
			default: 0,
			':is([data-side="top"], [data-side="left"])': 1,
		},
		borderRightWidth: {
			default: 0,
			':is([data-side="top"], [data-side="left"])': 1,
		},
	},
	description: { marginTop: 2, marginBottom: 12 },
	slots: { display: 'grid', gap: 6 },
	slot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		height: 38,
		paddingBlock: 0,
		paddingInline: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			':is([aria-checked="true"])': brand.accent,
		},
		borderRadius: shape.input,
		boxShadow: {
			default: null,
			':is([aria-checked="true"])': `inset 0 0 0 1px ${brand.accent}`,
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':is([aria-checked="true"])': `color-mix(in oklab, ${brand.accent} 8%, transparent)`,
		},
		color: 'inherit',
		fontFamily: 'inherit',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		transitionProperty: 'background-color, border-color',
		transitionDuration: motion.fastDuration,
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
		},
		outlineOffset: 1,
	},
	time: {
		fontVariationSettings: font.normal,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	submit: { width: '100%', marginTop: 12 },
})

export default function Schedule() {
	const [pick, setPick] = createSignal('tomorrow')
	const [scheduled, setScheduled] = createSignal<string | null>(null)
	const chosen = () => releaseSlots.find((slot) => slot.id === scheduled())
	const look = popoverStyle()
	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.tag)}>
				<IconGitPullRequest
					aria-hidden="true"
					size={16}
					{...stylex.props(s.tagIcon)}
				/>
				Release
			</p>
			<p {...stylex.props(s.version)}>v2.14.0</p>
			<p {...stylex.props(s.meta)}>
				{chosen()
					? `Ships ${chosen()!.day.toLowerCase()} at ${chosen()!.time}`
					: '12 commits since v2.13.2'}
			</p>
			<Popover>
				<PopoverTrigger
					render={(props) => (
						<button
							{...props}
							{...button({ variant: 'secondary', leadingIcon: true })}
						>
							<IconCalendar aria-hidden="true" {...buttonStyle().icon()} />
							{chosen() ? 'Reschedule' : 'Schedule'}
						</button>
					)}
				/>
				<PopoverContent
					side="bottom"
					sideOffset={10}
					collisionPadding={12}
					{...look.content(s.panel)}
				>
					<PopoverArrow {...stylex.props(s.arrow)} />
					<PopoverTitle {...look.title()}>Ship v2.14.0</PopoverTitle>
					<PopoverDescription styles={s.description}>
						Rolls out to all regions.
					</PopoverDescription>
					<div
						role="radiogroup"
						aria-label="Release time"
						{...stylex.props(s.slots)}
					>
						<For each={releaseSlots}>
							{(slot) => (
								<button
									type="button"
									role="radio"
									aria-checked={pick() === slot.id ? 'true' : 'false'}
									{...stylex.props(s.slot)}
									onClick={() => setPick(slot.id)}
								>
									<span>{slot.day}</span>
									<span {...stylex.props(s.time)}>{slot.time}</span>
								</button>
							)}
						</For>
					</div>
					<PopoverClose
						render={(props) => (
							<button {...props} {...button({}, s.submit)}>
								Schedule release
							</button>
						)}
						onClick={() => setScheduled(pick())}
					/>
				</PopoverContent>
			</Popover>
		</div>
	)
}
