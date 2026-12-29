import { kbd } from '@celados/glaze/stylex/kbd'
import {
	brand,
	brandScale,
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
import {
	scrubTo,
	stepBy,
	stepFromKey,
	type NumberRange,
} from '@ui-sdk/core/number'
import {
	Slider,
	SliderControl,
	SliderIndicator,
	SliderThumb,
	SliderTrack,
} from '@ui-sdk/solid/slider'
import { createSignal, For } from 'solid-js'

type Kind = 'intro' | 'verse' | 'chorus' | 'bridge' | 'outro'

const SECTIONS: { at: number; label: string; kind: Kind }[] = [
	{ at: 0, label: 'Intro', kind: 'intro' },
	{ at: 9.5, label: 'Verse', kind: 'verse' },
	{ at: 24, label: 'Chorus', kind: 'chorus' },
	{ at: 38.5, label: 'Bridge', kind: 'bridge' },
	{ at: 52, label: 'Outro', kind: 'outro' },
]
const SONG = 60
const songRange: NumberRange = {
	min: 0,
	max: SONG,
	step: 0.1,
	largeStep: 5,
	snap: { points: SECTIONS.map((section) => section.at), threshold: 1.5 },
}

const clock = (time: number) =>
	`${Math.floor(time / 60)}:${(time % 60).toFixed(1).padStart(4, '0')}`
const sectionAt = (time: number) =>
	SECTIONS.reduce(
		(found, section) => (section.at <= time ? section : found),
		SECTIONS[0],
	)
const percent = (time: number) => `${(time / SONG) * 100}%`

// A waveform that reads like the arrangement: quiet intro, a loud chorus, a fading outro.
const BARS = Array.from({ length: 120 }, (_, index) => {
	const time = ((index + 0.5) / 120) * SONG
	const section = sectionAt(time)
	const energy = {
		Intro: 0.32,
		Verse: 0.56,
		Chorus: 0.9,
		Bridge: 0.48,
		Outro: 0.5 - (time - 52) / 20,
	}[section.label]!
	const noise = Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1
	const pulse = 0.72 + 0.28 * Math.sin(index * 0.9)
	return {
		index,
		height: Math.max(0.08, energy * (0.55 + 0.45 * noise) * pulse),
		kind: section.kind,
	}
})
const BY_SECTION = SECTIONS.map((section) => ({
	kind: section.kind,
	bars: BARS.filter((bar) => bar.kind === section.kind),
}))

// The sections' colors: a status solid each, the quiet intro in gray. Solids read on the dark tile in any page mode.
const hue = stylex.create({
	tint: {
		color: {
			default: colors.mutedForeground,
			':is([data-kind=verse])': info.primary,
			':is([data-kind=chorus])': warning.primary,
			':is([data-kind=bridge])': success.primary,
			':is([data-kind=outro])': danger.primary,
		},
	},
})
const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		minWidth: 0,
		containerType: 'inline-size',
	},
	head: { display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 },
	lcd: {
		display: 'flex',
		alignItems: 'baseline',
		gap: 6,
		flex: 'none',
		margin: 0,
		paddingTop: 7,
		paddingInline: 10,
		paddingBottom: 6,
		borderRadius: shape.item,
		backgroundColor: colors.background,
		boxShadow: `inset 0 1px 3px ${colors.scrim}, 0 0 0 1px ${colors.border}`,
		fontFamily: font.mono,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
	},
	clock: {
		minWidth: '6ch',
		color: brandScale.step11,
		fontSize: typography.fontSize7,
		fontVariantNumeric: 'tabular-nums',
		textShadow: `0 0 10px color-mix(in oklab, ${brandScale.step11} 45%, transparent)`,
	},
	total: { color: brandScale.step8, fontSize: typography.fontSize3 },
	section: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		margin: 0,
		color: {
			default: colors.mutedForeground,
			':is([data-on])': colors.cardForeground,
		},
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
	},
	dot: {
		width: 8,
		height: 8,
		borderRadius: shape.round,
		backgroundColor: 'currentColor',
		boxShadow: '0 0 0 3px color-mix(in oklab, currentColor 18%, transparent)',
	},
	meta: {
		display: {
			default: 'flex',
			'@container (max-width: 440px)': 'none',
		},
		flexDirection: 'column',
		alignItems: 'flex-end',
		gap: 4,
		minWidth: 0,
		margin: 0,
		marginLeft: 'auto',
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
	},
	track: { fontVariationSettings: font.semibold },
	free: { display: 'inline-flex', alignItems: 'center', gap: 4 },
	control: {
		position: 'relative',
		display: 'grid',
		height: 94,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `inset 0 0 0 1px ${colors.border}, inset 0 1px 6px ${colors.scrim}`,
		cursor: 'pointer',
		userSelect: 'none',
	},
	layer: { gridArea: '1 / 1' },
	art: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		paddingTop: 7,
		paddingBottom: 8,
		overflow: 'hidden',
		borderRadius: shape.container,
		pointerEvents: 'none',
	},
	lanes: { position: 'relative', flex: 'none', height: 20 },
	lane: {
		position: 'absolute',
		top: 0,
		display: 'flex',
		alignItems: 'center',
		height: '100%',
		paddingInline: 7,
		overflow: 'hidden',
		borderLeftWidth: 2,
		borderLeftStyle: 'solid',
		borderLeftColor: 'currentColor',
		backgroundColor: {
			default: 'color-mix(in oklab, currentColor 22%, transparent)',
			':is([data-active])':
				'color-mix(in oklab, currentColor 55%, transparent)',
		},
		boxShadow: `inset -2px 0 0 ${colors.card}`,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
		transitionProperty: 'background-color',
		transitionDuration: motion.moderateDuration,
	},
	laneText: {
		color: {
			default: colors.cardForeground,
			':is([data-active] *)': colors.foreground,
		},
	},
	waves: { position: 'relative', flex: 1 },
	wave: {
		position: 'absolute',
		inset: 0,
		width: '100%',
		height: '100%',
		opacity: 0.3,
	},
	waveOn: { opacity: 1 },
	bars: { fill: 'currentColor' },
	played: { position: 'absolute', inset: 0 },
	rail: { height: '100%' },
	fill: {
		borderRadius: `${shape.container} 0 0 ${shape.container}`,
		backgroundImage: `linear-gradient(to right, transparent 40%, color-mix(in oklab, ${colors.cardForeground} 5%, transparent))`,
		pointerEvents: 'none',
	},
	thumb: {
		display: 'flex',
		justifyContent: 'center',
		width: 18,
		height: '100%',
		cursor: { default: 'grab', ':is([data-dragging] *)': 'grabbing' },
		'::before': {
			content: '""',
			width: 2,
			height: '100%',
			backgroundColor: colors.cardForeground,
			boxShadow: `0 0 10px color-mix(in oklab, ${colors.cardForeground} 35%, transparent)`,
		},
	},
	cap: {
		position: 'absolute',
		top: -6,
		left: '50%',
		width: 14,
		height: 12,
		borderRadius: '3px 3px 7px 7px',
		backgroundColor: colors.cardForeground,
		boxShadow: `0 2px 5px ${colors.scrim}`,
		translate: '-50% 0',
		scale: { default: 1, ':is([data-dragging] *)': 1.18 },
		outlineWidth: { default: 0, ':is(:has(> :focus-visible) > *)': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'scale',
		transitionDuration: motion.moderateDuration,
	},
	ruler: {
		display: 'flex',
		justifyContent: 'space-between',
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
	},
})

function Waveform(props: { on?: boolean }) {
	return (
		<svg
			{...stylex.attrs(s.wave, props.on && s.waveOn)}
			viewBox="0 0 120 40"
			preserveAspectRatio="none"
			aria-hidden="true"
		>
			<For each={BY_SECTION}>
				{(group) => (
					<g {...stylex.attrs(s.bars, hue.tint)} data-kind={group.kind}>
						<For each={group.bars}>
							{(bar) => (
								<rect
									x={bar.index + 0.18}
									width={0.64}
									y={(20 - bar.height * 19).toFixed(3)}
									height={(bar.height * 38).toFixed(3)}
								/>
							)}
						</For>
					</g>
				)}
			</For>
		</svg>
	)
}

/** Scrub a song; the playhead snaps to section starts within 1.5 s, and ⌘ scrubs freely. */
export default function TimelineDemo() {
	const [time, setTime] = createSignal(17)
	const section = () => SECTIONS.find((candidate) => candidate.at === time())
	const current = () => sectionAt(time())
	return (
		<Slider
			{...stylex.attrs(s.root)}
			value={time()}
			min={0}
			max={SONG}
			step={0.1}
			largeStep={5}
			format={(value) => {
				const on = SECTIONS.find((candidate) => candidate.at === value)
				return on ? `${clock(value)}, ${on.label}` : clock(value)
			}}
			onValueChange={(next, details) => {
				const value = next as number
				const event = details.event as
					| (KeyboardEvent & PointerEvent)
					| undefined
				const free = !!(event?.metaKey || event?.ctrlKey)
				const move =
					details.reason === 'step-key' && event ? stepFromKey(event) : null
				if (move) {
					setTime(stepBy(time(), move, songRange, { snap: !free }))
				} else {
					setTime(scrubTo(value, songRange, { snap: !free }).value)
				}
			}}
		>
			<div {...stylex.attrs(s.head)}>
				<p {...stylex.attrs(s.lcd)} aria-hidden="true">
					<span {...stylex.attrs(s.clock)}>{clock(time())}</span>
					<span {...stylex.attrs(s.total)}>/ 1:00.0</span>
				</p>
				<p {...stylex.attrs(s.section)} data-on={section() ? '' : undefined}>
					<span
						{...stylex.attrs(s.dot, hue.tint)}
						data-kind={current().kind}
						aria-hidden="true"
					/>
					{section() ? section()!.label : `In ${current().label}`}
				</p>
				<p {...stylex.attrs(s.meta)}>
					<span {...stylex.attrs(s.track)}>Glasshouse · demo 3</span>
					<span {...stylex.attrs(s.free)}>
						<kbd {...kbd()}>⌘</kbd> scrubs freely
					</span>
				</p>
			</div>
			<SliderControl {...stylex.attrs(s.control)}>
				<div {...stylex.attrs(s.layer, s.art)} aria-hidden="true">
					<div {...stylex.attrs(s.lanes)}>
						<For each={SECTIONS}>
							{(candidate, index) => (
								<span
									{...stylex.attrs(s.lane, hue.tint)}
									data-kind={candidate.kind}
									data-active={candidate === section() ? '' : undefined}
									style={{
										left: percent(candidate.at),
										width: percent(
											(SECTIONS[index() + 1]?.at ?? SONG) - candidate.at,
										),
									}}
								>
									<span {...stylex.attrs(s.laneText)}>{candidate.label}</span>
								</span>
							)}
						</For>
					</div>
					<div {...stylex.attrs(s.waves)}>
						<Waveform />
						<div
							{...stylex.attrs(s.played)}
							style={{
								'clip-path': `inset(0 calc(100% - ${percent(time())}) 0 0)`,
							}}
						>
							<Waveform on />
						</div>
					</div>
				</div>
				<SliderTrack {...stylex.attrs(s.layer, s.rail)}>
					<SliderIndicator {...stylex.attrs(s.fill)} />
					<SliderThumb aria-label="Playhead" {...stylex.attrs(s.thumb)}>
						<span {...stylex.attrs(s.cap)} aria-hidden="true" />
					</SliderThumb>
				</SliderTrack>
			</SliderControl>
			<div {...stylex.attrs(s.ruler)} aria-hidden="true">
				<For each={['0:00', '0:15', '0:30', '0:45', '1:00']}>
					{(mark) => <span>{mark}</span>}
				</For>
			</div>
		</Slider>
	)
}
