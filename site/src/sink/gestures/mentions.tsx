import type { JSX } from '@solidjs/web'

import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createPointerKind, isFocusFromKeyboard, sourceOf } from '@ui-sdk/core'
import { clamp } from '@ui-sdk/core/number'
import { usePreference } from '@ui-sdk/solid/preferences'
import { createSignal, createUniqueId, onSettled, Show } from 'solid-js'

const PEOPLE: Record<string, { name: string; role: string; time: string }> = {
	maya: { name: 'Maya Chen', role: 'Design lead', time: '4:12 PM in Lisbon' },
	jonas: {
		name: 'Jonas Weber',
		role: 'Infrastructure',
		time: '5:12 PM in Berlin',
	},
	priya: { name: 'Priya Raman', role: 'Product', time: '8:42 PM in Pune' },
}

const SOURCES: Record<string, string> = {
	mouse: 'Opened by hover',
	touch: 'Opened by tap',
	pen: 'Opened by pen',
	keyboard: 'Opened from the keyboard',
	virtual: 'Opened by a virtual click',
}

const initials = (name: string) =>
	name
		.split(' ')
		.map((part) => part[0])
		.join('')

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	thread: {
		position: 'relative',
		display: 'grid',
		alignContent: 'center',
		gap: 14,
		width: '100%',
		maxWidth: 460,
	},
	hint: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'space-between',
		gap: '4px 12px',
		margin: 0,
		paddingInline: 4,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	source: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.cardForeground,
	},
	message: {
		display: 'flex',
		gap: 10,
		padding: 14,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	avatar: {
		display: 'grid',
		flex: 'none',
		placeItems: 'center',
		width: 32,
		height: 32,
		borderRadius: shape.round,
		// The mention chips' soft accent: white initials on the accent fill
		// read at 2.8:1.
		backgroundColor: `color-mix(in oklab, ${brand.accent} 22%, ${colors.card})`,
		color: `color-mix(in oklch, ${brand.accent} 80%, ${colors.cardForeground})`,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
	},
	body: { display: 'grid', gap: 2, minWidth: 0 },
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	author: {
		marginInlineEnd: 4,
		color: colors.cardForeground,
		fontVariationSettings: font.semibold,
	},
	text: { margin: 0, fontSize: typography.fontSize5, lineHeight: 1.55 },
	mention: {
		paddingBlock: 0,
		paddingInline: 3,
		borderWidth: 0,
		borderRadius: shape.small,
		backgroundColor: {
			default: `color-mix(in oklab, ${brand.accent} 14%, transparent)`,
			':is([aria-expanded="true"])': `color-mix(in oklab, ${brand.accent} 24%, transparent)`,
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklab, ${brand.accent} 24%, transparent)`,
			},
		},
		color: `color-mix(in oklch, ${brand.accent} 80%, ${colors.cardForeground})`,
		fontFamily: 'inherit',
		fontSize: 'inherit',
		lineHeight: 'inherit',
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		transitionProperty: 'background-color',
		transitionDuration: motion.colorFade,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 1,
	},
	card: {
		position: 'absolute',
		top: 0,
		left: 0,
		zIndex: 1,
		display: 'grid',
		gridTemplateColumns: 'auto 1fr',
		columnGap: 10,
		alignItems: 'center',
		width: 'min(232px, 100%)',
		boxSizing: 'border-box',
		padding: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 8px 24px -12px ${colors.scrim}`,
		opacity: 0,
		scale: 0.96,
		transformOrigin: 'top left',
		pointerEvents: 'none',
		transitionProperty: 'opacity, scale',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: 'ease-out',
	},
	cardOpen: { opacity: 1, scale: 1, pointerEvents: 'auto' },
	// A card that is already open glides to the next name instead of jumping.
	cardMoving: {
		transitionProperty: 'opacity, scale, translate',
		transitionDuration: `${motion.moderateDuration}, ${motion.moderateDuration}, ${motion.slowDuration}`,
	},
	cardAvatar: {
		gridRow: 'span 3',
		width: 40,
		height: 40,
		fontSize: typography.fontSize4,
	},
	cardName: { fontVariationSettings: font.semibold },
	cardRole: { fontSize: typography.fontSize4, color: colors.mutedForeground },
	cardTime: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
})

/** A mouse previews on hover and pins on click; a finger opens on tap; Tab opens from the keys. */
export default function MentionPreviews() {
	const pointerKind = createPointerKind()
	const kind = usePreference(pointerKind)
	const cardId = createUniqueId()
	let thread: HTMLDivElement | undefined
	let timer = 0
	const [open, setOpen] = createSignal<string | null>(null)
	const [pinned, setPinned] = createSignal(false)
	const [person, setPerson] = createSignal('maya')
	const [place, setPlace] = createSignal({ x: 0, y: 0, fresh: true })
	const [source, setSource] = createSignal<string | null>(null)

	onSettled(() => () => clearTimeout(timer))

	const show = (target: HTMLElement, id: string, how: string, pin = false) => {
		clearTimeout(timer)
		const box = thread!
		const width = Math.min(232, box.clientWidth)
		setPlace({
			x: clamp(target.offsetLeft, 0, box.clientWidth - width),
			y: target.offsetTop + target.offsetHeight + 6,
			fresh: open() === null,
		})
		setPerson(id)
		setOpen(id)
		setPinned(pin)
		setSource(how)
	}
	const close = () => {
		clearTimeout(timer)
		setOpen(null)
		setPinned(false)
	}
	const closeSoon = () => {
		clearTimeout(timer)
		if (!pinned()) {
			timer = window.setTimeout(close, 220)
		}
	}

	function Mention(props: { id: string; children: JSX.Element }) {
		return (
			<button
				type="button"
				data-mention=""
				aria-expanded={open() === props.id ? 'true' : 'false'}
				aria-controls={cardId}
				onPointerEnter={(event) => {
					if (
						kind().hover !== 'hover' ||
						event.pointerType !== 'mouse' ||
						pinned()
					) {
						return
					}
					const target = event.currentTarget
					clearTimeout(timer)
					timer = window.setTimeout(
						() => show(target, props.id, 'mouse'),
						open() ? 0 : 320,
					)
				}}
				onPointerLeave={closeSoon}
				onFocus={(event) => {
					if (isFocusFromKeyboard()) {
						show(event.currentTarget, props.id, 'keyboard')
					}
				}}
				onBlur={(event) => {
					const next = event.relatedTarget
					if (!(next instanceof HTMLElement && next.dataset.mention === '')) {
						close()
					}
				}}
				onClick={(event) => {
					if (open() === props.id && pinned()) {
						close()
						return
					}
					show(event.currentTarget, props.id, sourceOf(event), true)
				}}
				{...stylex.props(s.mention)}
			>
				{props.children}
			</button>
		)
	}

	const hint = () =>
		kind().hover === 'hover'
			? 'Hover a name to preview it. Click to pin.'
			: kind().hover === 'none'
				? 'Tap a name to open it.'
				: 'Point at a name, tap it, or Tab to it.'
	const shown = () => PEOPLE[person()]

	return (
		<div
			ref={thread}
			onKeyDown={(event) => event.key === 'Escape' && open() && close()}
			{...stylex.props(s.thread)}
		>
			<p {...stylex.props(s.hint)}>
				<span>{hint()}</span>
				<Show when={source()}>
					{(how) => <span {...stylex.props(s.source)}>{SOURCES[how()]}</span>}
				</Show>
			</p>
			<div {...stylex.props(s.message)}>
				<span aria-hidden="true" {...stylex.props(s.avatar)}>
					AL
				</span>
				<div {...stylex.props(s.body)}>
					<span {...stylex.props(s.meta)}>
						<strong {...stylex.props(s.author)}>Alex Lindqvist</strong> 10:24
					</span>
					<p {...stylex.props(s.text)}>
						<Mention id="maya">@Maya</Mention> can you check the new onboarding
						with <Mention id="jonas">@Jonas</Mention> before Friday?{' '}
						<Mention id="priya">@Priya</Mention> has the launch checklist.
					</p>
				</div>
			</div>
			<div
				id={cardId}
				aria-hidden={open() ? undefined : 'true'}
				onPointerEnter={() => clearTimeout(timer)}
				onPointerLeave={closeSoon}
				{...stylex.props(
					s.card,
					open() !== null && s.cardOpen,
					open() !== null && !place().fresh && s.cardMoving,
				)}
				style={{ translate: `${place().x}px ${place().y}px` }}
			>
				<span aria-hidden="true" {...stylex.props(s.avatar, s.cardAvatar)}>
					{initials(shown().name)}
				</span>
				<span {...stylex.props(s.cardName)}>{shown().name}</span>
				<span {...stylex.props(s.cardRole)}>{shown().role}</span>
				<span {...stylex.props(s.cardTime)}>{shown().time}</span>
			</div>
		</div>
	)
}
