import { IconRotateCcw, IconTrash } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindHold } from '@ui-sdk/core'
import { createSignal, createUniqueId, onSettled, Show } from 'solid-js'

const HOLD_DELAY = 1200

const nudge = stylex.keyframes({
	'30%': { transform: 'translateX(-3px)' },
	'60%': { transform: 'translateX(3px)' },
})
const rise = stylex.keyframes({
	from: { opacity: 0, transform: 'translateY(4px)' },
})

const holding = ':is([data-holding])'
const holdingChild = ':is([data-holding] *)'

const s = stylex.create({
	root: { display: 'grid', gap: 10, width: '100%', maxWidth: 240 },
	project: {
		display: 'grid',
		gridTemplateColumns: 'auto 1fr',
		columnGap: 10,
		alignItems: 'center',
		padding: 12,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
		transitionProperty: 'opacity, transform',
		transitionDuration: motion.slowDuration,
		transitionTimingFunction: 'ease-out',
	},
	projectGone: { opacity: 0.45, transform: 'scale(0.97)' },
	icon: {
		gridRow: 'span 2',
		display: 'grid',
		placeItems: 'center',
		width: 32,
		height: 32,
		borderRadius: shape.container,
		backgroundColor: danger.soft,
		color: danger.text,
	},
	name: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	hold: {
		position: 'relative',
		overflow: 'hidden',
		width: '100%',
		userSelect: 'none',
		touchAction: 'manipulation',
		transform: { default: null, [holding]: 'scale(0.98)' },
		transitionProperty: 'transform',
		transitionDuration: motion.moderateDuration,
	},
	fill: {
		position: 'absolute',
		inset: 0,
		backgroundColor: danger.softActive,
		transform: { default: 'scaleX(0)', [holdingChild]: 'scaleX(1)' },
		transformOrigin: { default: 'left', ':dir(rtl)': 'right' },
		transitionProperty: 'transform',
		// The fill shows how long is left, so it keeps its duration under reduced motion.
		transitionDuration: {
			default: motion.slowDuration,
			[holdingChild]: 'var(--hold-delay)',
		},
		transitionTimingFunction: { default: 'ease-out', [holdingChild]: 'linear' },
	},
	label: { position: 'relative' },
	hint: {
		fontSize: typography.fontSize3,
		textAlign: 'center',
		color: colors.mutedForeground,
	},
	hintEarly: {
		color: danger.text,
		animationName: nudge,
		animationDuration: '320ms',
		animationTimingFunction: 'ease-out',
	},
	done: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		height: 36,
		paddingInlineStart: 4,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		animationName: rise,
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'ease-out',
	},
})

/** Press and hold to delete; letting go early, or Escape, does nothing. */
export default function HoldToDelete() {
	const hint = createUniqueId()
	const [deleted, setDeleted] = createSignal(false)
	const [early, setEarly] = createSignal(false)
	// Whether the next button to mount takes focus: the one that was focused went away.
	let refocus = false
	const restore = (event: MouseEvent) => {
		refocus = document.activeElement === event.currentTarget
		setEarly(false)
		setDeleted(false)
	}

	function HoldButton() {
		let el: HTMLButtonElement | undefined
		onSettled(() => {
			if (!el) return
			if (refocus) {
				refocus = false
				el.focus()
			}
			const button = el
			return bindHold(button, {
				delay: HOLD_DELAY,
				// A block body: an onPress that returns false refuses the press, and a setter returns its value.
				onPress: () => {
					setEarly(false)
				},
				onHold: () => {
					refocus = document.activeElement === button
					setDeleted(true)
				},
				onEnd: ({ held, canceled }) => {
					setEarly(!held && !canceled)
				},
			})
		})
		return (
			<button
				ref={el}
				type="button"
				aria-describedby={hint}
				{...button({ variant: 'destructive' }, s.hold)}
			>
				<span aria-hidden="true" {...stylex.attrs(s.fill)} />
				<span {...stylex.attrs(s.label)}>Delete project</span>
			</button>
		)
	}

	function Undo() {
		let el: HTMLButtonElement | undefined
		onSettled(() => {
			if (el && refocus) {
				refocus = false
				el.focus()
			}
		})
		return (
			<button
				ref={el}
				type="button"
				onClick={restore}
				{...button({ variant: 'ghost', leadingIcon: true })}
			>
				<IconRotateCcw aria-hidden="true" {...buttonStyle().icon()} />
				Undo
			</button>
		)
	}

	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.project, deleted() && s.projectGone)}>
				<span aria-hidden="true" {...stylex.attrs(s.icon)}>
					<IconTrash size={16} />
				</span>
				<span {...stylex.attrs(s.name)}>acme-storefront</span>
				<span {...stylex.attrs(s.meta)}>Production · 128 deploys</span>
			</div>
			<Show
				when={!deleted()}
				fallback={
					<div role="status" {...stylex.attrs(s.done)}>
						<span>Project deleted.</span>
						<Undo />
					</div>
				}
			>
				<HoldButton />
				<span id={hint} {...stylex.attrs(s.hint, early() && s.hintEarly)}>
					{early() ? 'Keep holding to delete.' : 'Press and hold. Esc cancels.'}
				</span>
			</Show>
		</div>
	)
}
