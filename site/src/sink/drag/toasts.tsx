import type { Component } from 'solid-js'

import {
	IconCircleCheck,
	IconCreditCard,
	IconMessageCircle,
	IconRotateCcw,
	IconX,
} from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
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
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { bindDrag, dragThreshold } from '@ui-sdk/core'
import { scrubTo } from '@ui-sdk/core/number'
import { createSignal, flush, For, onSettled, Show } from 'solid-js'

import { reduced } from './shared'

const canHover = '@media (hover: hover) and (pointer: fine)'

type Toast = {
	id: string
	icon: Component<{ size?: number }>
	kind: 'success' | 'info' | 'warning'
	title: string
	body: string
	time: string
}

const TOASTS: Toast[] = [
	{
		id: 'build',
		icon: IconCircleCheck,
		kind: 'success',
		title: 'Build passed',
		body: 'web-app · main · 2m 14s',
		time: 'now',
	},
	{
		id: 'comment',
		icon: IconMessageCircle,
		kind: 'info',
		title: 'Mara Ilunga',
		body: 'Can we move the legend under the map?',
		time: '4m',
	},
	{
		id: 'payout',
		icon: IconCreditCard,
		kind: 'warning',
		title: 'Payout sent',
		body: '$2,316.40 to account ending 0932',
		time: '1h',
	},
]

const DISMISS_AT = 0.3
const LEAVE_MS = 440

const shadow = `0 1px 2px color-mix(in oklab, ${colors.cardForeground} 8%, transparent), 0 12px 26px -16px color-mix(in oklab, ${colors.cardForeground} 45%, transparent)`
const spring = `${motion.slowSpringDuration} ${motion.slowSpringEasing}`

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: '100%',
		maxWidth: 300,
	},
	head: { marginBottom: 6, textAlign: 'center' },
	time: {
		margin: 0,
		color: colors.cardForeground,
		fontSize: typography.fontSize9,
		fontVariationSettings: font.normal,
		lineHeight: 1,
		letterSpacing: '-0.02em',
		fontVariantNumeric: 'tabular-nums',
	},
	date: {
		marginTop: 8,
		marginBottom: 0,
		color: colors.mutedForeground,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		margin: 0,
		marginBottom: -8,
		padding: 0,
		listStyle: 'none',
	},
	// Rows carry their gap as a bottom margin, so a leaving row folds its gap away with it.
	row: {
		display: 'grid',
		gridTemplateRows: { default: '1fr', ':is([data-leaving])': '0fr' },
		marginBottom: { default: 8, ':is([data-leaving])': 0 },
		opacity: {
			default: 1,
			':is([data-leaving])': 0,
			':is([data-round] *)': { '@starting-style': 0 },
		},
		translate: {
			default: '0 0',
			':is([data-round] *)': { '@starting-style': '0 -8px' },
		},
		transitionProperty: 'grid-template-rows, margin-bottom, opacity, translate',
		transitionDuration: `${motion.slowDuration}, ${motion.slowDuration}, ${motion.moderateDuration}, ${motion.slowDuration}`,
		transitionDelay: '180ms, 180ms, 180ms, 0ms',
		transitionTimingFunction: 'ease-out',
	},
	slot: {
		position: 'relative',
		minHeight: 0,
		overflow: 'hidden',
		borderRadius: shape.panel,
		boxShadow: shadow,
	},
	behind: {
		position: 'absolute',
		insetBlock: 0,
		display: 'flex',
		alignItems: 'center',
		overflow: 'hidden',
		backgroundColor: {
			default: `color-mix(in oklch, ${colors.cardForeground} 9%, ${colors.card})`,
			':is([data-dismissing])': danger.primary,
		},
		color: {
			default: colors.mutedForeground,
			':is([data-dismissing])': danger.primaryForeground,
		},
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
		transition: {
			default: `width ${spring}, background-color ${motion.moderateDuration}, color ${motion.moderateDuration}`,
			':is([data-dragging])': `background-color ${motion.moderateDuration}, color ${motion.moderateDuration}`,
			':is([data-leaving] *)': `width ${motion.slowDuration} ease-out`,
		},
	},
	start: { left: 0, justifyContent: 'flex-end', paddingRight: 32 },
	end: { right: 0, justifyContent: 'flex-start', paddingLeft: 32 },
	toast: {
		position: 'relative',
		display: 'flex',
		alignItems: 'flex-start',
		gap: 12,
		paddingBlock: 12,
		paddingLeft: 12,
		paddingRight: 10,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		color: colors.cardForeground,
		cursor: { default: 'grab', ':is([data-dragging])': 'grabbing' },
		touchAction: 'pan-y',
		userSelect: 'none',
		boxShadow: {
			default: 'none',
			':is([data-dragging])': `0 6px 18px -4px color-mix(in oklab, ${colors.cardForeground} 35%, transparent)`,
		},
		transition: {
			default: `translate ${spring}, box-shadow ${motion.moderateDuration}`,
			':is([data-dragging])': `box-shadow ${motion.moderateDuration}`,
			':is([data-leaving] *)': `translate ${motion.slowDuration} ease-out`,
		},
	},
	icon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 34,
		height: 34,
		borderRadius: shape.container,
		boxShadow: `inset 0 1px 0 color-mix(in oklab, white 25%, transparent)`,
	},
	success: {
		backgroundColor: success.primary,
		color: success.primaryForeground,
	},
	info: { backgroundColor: info.primary, color: info.primaryForeground },
	warning: {
		backgroundColor: warning.primary,
		color: warning.primaryForeground,
	},
	text: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		flex: 1,
		minWidth: 0,
		lineHeight: 1.35,
	},
	top: { display: 'flex', alignItems: 'baseline', gap: 8 },
	title: {
		minWidth: 0,
		overflow: 'hidden',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
	},
	ago: {
		flex: 'none',
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
	},
	body: {
		color: colors.mutedForeground,
		fontSize: typography.fontSize4,
		textWrap: 'pretty',
	},
	close: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 24,
		height: 24,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.cardForeground },
		},
		cursor: 'pointer',
		outline: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 1,
		transitionProperty: 'background-color, color',
		transitionDuration: motion.colorFade,
	},
	empty: {
		paddingBlock: 28,
		color: colors.mutedForeground,
		fontSize: typography.fontSize4,
		lineHeight: 1.3,
		textAlign: 'center',
	},
	again: {
		alignSelf: 'center',
		opacity: { default: 0, ':is([data-shown])': 1 },
		visibility: { default: 'hidden', ':is([data-shown])': 'visible' },
		transition: {
			default: `opacity ${motion.moderateDuration}, visibility 0s ${motion.moderateDuration}`,
			':is([data-shown])': `opacity ${motion.moderateDuration}`,
		},
	},
})

function SwipeToast(props: {
	toast: Toast
	onDismiss: (byButton: boolean) => void
}) {
	const [offset, setOffset] = createSignal(0)
	const [dragging, setDragging] = createSignal(false)
	const [dismissing, setDismissing] = createSignal(false)
	const [leaving, setLeaving] = createSignal(false)
	let card: HTMLDivElement | undefined
	let stop: (() => void) | undefined
	let timer = 0
	onSettled(() => () => {
		stop?.()
		clearTimeout(timer)
	})

	const dismiss = (side: number, byButton: boolean) => {
		const width = card?.offsetWidth ?? 260
		setOffset((side || 1) * (width + 16))
		setLeaving(true)
		timer = window.setTimeout(
			() => props.onDismiss(byButton),
			reduced() ? 0 : LEAVE_MS,
		)
	}

	const pointerdown = (
		event: PointerEvent & { currentTarget: HTMLDivElement },
	) => {
		if (
			event.button !== 0 ||
			leaving() ||
			(event.target as Element).closest('button')
		) {
			return
		}
		const width = event.currentTarget.offsetWidth
		// One snap point at 0: within 30% of the width there's a point to go back to; past it, none.
		const keeps = {
			min: -width * 2,
			max: width * 2,
			step: 1,
			snap: { points: [0], threshold: width * DISMISS_AT },
		}
		const startX = event.clientX
		let moved = 0
		stop?.()
		stop = bindDrag(event.currentTarget, event, {
			threshold: dragThreshold,
			cancelOnEscape: true,
			onStart: () => setDragging(true),
			onMove: ({ x }) => {
				moved = x - startX
				setOffset(moved)
				setDismissing(scrubTo(moved, keeps).point === undefined)
			},
			onEnd: (_end, canceled) => {
				stop = undefined
				setDragging(false)
				setDismissing(false)
				if (!canceled && scrubTo(moved, keeps).point === undefined) {
					dismiss(Math.sign(moved), false)
				} else {
					setOffset(0)
				}
			},
		})
	}

	const out = () => dismissing() || leaving()
	const ToastIcon = dynamic(() => props.toast.icon)
	return (
		<li {...stylex.props(s.row)} data-leaving={leaving() ? '' : undefined}>
			<div {...stylex.props(s.slot)}>
				<div
					{...stylex.props(s.behind, offset() < 0 ? s.end : s.start)}
					aria-hidden="true"
					data-dragging={dragging() ? '' : undefined}
					data-dismissing={out() ? '' : undefined}
					style={{
						width: `${Math.abs(offset()) + 18}px`,
						visibility: offset() === 0 && !dragging() ? 'hidden' : undefined,
					}}
				>
					<span>{out() ? 'Release to dismiss' : 'Dismiss'}</span>
				</div>
				<div
					ref={card}
					{...stylex.props(s.toast)}
					data-dragging={dragging() ? '' : undefined}
					onPointerDown={pointerdown}
					style={{ translate: `${offset()}px 0` }}
				>
					<span
						{...stylex.props(s.icon, s[props.toast.kind])}
						aria-hidden="true"
					>
						<ToastIcon size={16} />
					</span>
					<span {...stylex.props(s.text)}>
						<span {...stylex.props(s.top)}>
							<span {...stylex.props(s.title)}>{props.toast.title}</span>
							<span {...stylex.props(s.ago)}>{props.toast.time}</span>
						</span>
						<span {...stylex.props(s.body)}>{props.toast.body}</span>
					</span>
					<button
						type="button"
						data-close=""
						{...stylex.props(s.close)}
						aria-label={`Dismiss ${props.toast.title}`}
						onClick={() => dismiss(1, true)}
					>
						<IconX size={14} />
					</button>
				</div>
			</div>
		</li>
	)
}

/** Swipe a notification sideways; past a third of its width, letting go dismisses it. */
export default function ToastsDemo() {
	const [toasts, setToasts] = createSignal(TOASTS)
	// Set once a toast comes back, so returning toasts fade in; the first paint doesn't animate.
	const [returned, setReturned] = createSignal(false)
	let list: HTMLUListElement | undefined
	let again: HTMLButtonElement | undefined
	const missing = () => TOASTS.length - toasts().length

	const remove = (id: string, at: number | null) => {
		setToasts((current) => current.filter((toast) => toast.id !== id))
		if (at === null) return
		// The row is gone after the flush; focus the close button that took its place.
		flush()
		const buttons = list?.querySelectorAll<HTMLButtonElement>('[data-close]')
		const next = buttons?.[Math.min(at, buttons.length - 1)]
		;(next ?? again)?.focus()
	}

	return (
		<div {...stylex.props(s.root)} data-round={returned() ? '' : undefined}>
			<header {...stylex.props(s.head)}>
				<p {...stylex.props(s.time)}>8:15</p>
				<p {...stylex.props(s.date)}>Tuesday, November 3</p>
			</header>
			<ul ref={list} aria-label="Notifications" {...stylex.props(s.list)}>
				<For each={toasts()} keyed={(toast) => toast.id}>
					{(toast, index) => (
						<SwipeToast
							toast={toast()}
							onDismiss={(byButton) =>
								remove(toast().id, byButton ? index() : null)
							}
						/>
					)}
				</For>
				<Show when={toasts().length === 0}>
					<li {...stylex.props(s.empty)}>Nothing new since 8:00</li>
				</Show>
			</ul>
			<button
				ref={again}
				type="button"
				{...button({ variant: 'secondary', leadingIcon: true }, s.again)}
				data-shown={missing() ? '' : undefined}
				tabindex={missing() ? 0 : -1}
				aria-hidden={missing() ? undefined : 'true'}
				onClick={() => {
					setReturned(true)
					setToasts(TOASTS)
				}}
			>
				<IconRotateCcw size={16} aria-hidden="true" {...buttonStyle().icon()} />
				Show again
			</button>
		</div>
	)
}
