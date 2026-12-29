import {
	IconArrowUpRight,
	IconBookmark,
	IconEye,
	IconPin,
	IconShare,
} from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	typography,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { bindDrag } from '@ui-sdk/core'
import { sectorOf } from '@ui-sdk/core/gesture'
import { createEffect, createSignal, For, onCleanup } from 'solid-js'

const ACTIONS = [
	{ label: 'Save', done: 'Saved to Weekend list', icon: IconBookmark },
	{ label: 'Share', done: 'Link copied', icon: IconShare },
	{ label: 'Street view', done: 'Opening street view', icon: IconEye },
	{
		label: 'Directions',
		done: 'Route from your location',
		icon: IconArrowUpRight,
	},
]

const open = ':is([data-open] *)'

const s = stylex.create({
	radial: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
	},
	ring: {
		position: 'relative',
		width: 148,
		height: 148,
		borderRadius: '50%',
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.card} 40%, transparent)`,
			[open]: `color-mix(in oklab, ${colors.card} 85%, transparent)`,
		},
		boxShadow: { default: null, [open]: shadows.shadow4 },
		transitionProperty: 'background-color',
		transitionDuration: motion.moderateDuration,
	},
	pin: {
		position: 'absolute',
		left: '50%',
		top: '50%',
		display: 'grid',
		placeItems: 'center',
		width: 44,
		height: 44,
		padding: 0,
		boxSizing: 'border-box',
		borderWidth: 3,
		borderStyle: 'solid',
		borderColor: colors.card,
		borderRadius: '50%',
		backgroundColor: brand.accent,
		color: brand.accentForeground,
		boxShadow: `0 6px 14px -6px ${colors.scrim}`,
		translate: '-50% -50%',
		scale: { default: null, [open]: 0.9 },
		cursor: 'grab',
		touchAction: 'none',
		userSelect: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 3,
		transitionProperty: 'scale',
		transitionDuration: motion.moderateDuration,
	},
	// Each item sits `--x` / `--y` from the center when open, 40% of it closed.
	item: {
		'--x': '0px',
		'--y': '0px',
		position: 'absolute',
		left: '50%',
		top: '50%',
		display: 'grid',
		placeItems: 'center',
		width: 36,
		height: 36,
		padding: 0,
		borderWidth: 0,
		borderRadius: '50%',
		backgroundColor: {
			default: colors.card,
			':is([data-open] [data-active])': brand.accent,
		},
		color: {
			default: colors.mutedForeground,
			':is([data-open] [data-active])': brand.accentForeground,
		},
		boxShadow: `0 0 0 1px ${colors.border}`,
		translate: {
			default: 'calc(-50% + var(--x) * 0.4) calc(-50% + var(--y) * 0.4)',
			[open]: 'calc(-50% + var(--x)) calc(-50% + var(--y))',
		},
		scale: {
			default: 0.6,
			[open]: 1,
			':is([data-open] [data-active])': 1.15,
		},
		opacity: { default: 0, [open]: 1 },
		pointerEvents: { default: 'none', [open]: 'auto' },
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'translate, scale, opacity, background-color, color',
		transitionDuration: motion.slowSpringDuration,
		transitionTimingFunction: motion.slowSpringEasing,
	},
	up: { '--y': '-52px' },
	right: { '--x': '52px' },
	down: { '--y': '52px' },
	left: { '--x': '-52px' },
	caption: {
		margin: 0,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
})

/** Press the pin and swipe toward an action, release to run it; a tap leaves the ring open. Arrows pick, Enter runs, Escape closes. */
export default function RadialMenu() {
	const [isOpen, setOpen] = createSignal(false)
	const [active, setActive] = createSignal(-1)
	const [result, setResult] = createSignal<string | null>(null)
	let root: HTMLDivElement | undefined
	let stop: (() => void) | undefined
	onCleanup(() => stop?.())

	// A press outside closes the ring while it is open.
	createEffect(isOpen, (opened) => {
		if (!opened) return
		const away = (event: PointerEvent) => {
			if (!root?.contains(event.target as Node)) setOpen(false)
		}
		document.addEventListener('pointerdown', away)
		return () => document.removeEventListener('pointerdown', away)
	})

	const choose = (index: number) => {
		setResult(ACTIONS[index]!.done)
		setOpen(false)
		setActive(-1)
	}

	const down = (event: PointerEvent) => {
		if (event.button !== 0) return
		const el = event.currentTarget as HTMLButtonElement
		const rect = el.getBoundingClientRect()
		const center = {
			x: rect.left + rect.width / 2,
			y: rect.top + rect.height / 2,
		}
		let current = -1
		let strayed = false
		setOpen(true)
		setActive(-1)
		stop?.()
		stop = bindDrag(el, event, {
			cancelOnEscape: true,
			onMove: ({ x, y }) => {
				current = sectorOf(x - center.x, y - center.y, ACTIONS.length, {
					deadZone: 24,
				})
				if (current >= 0) strayed = true
				setActive(current)
			},
			onEnd: (_event, canceled) => {
				if (canceled) setOpen(false)
				else if (current >= 0) choose(current)
				else if (strayed) setOpen(false)
				// A press without a stroke leaves the menu open to click.
			},
		})
	}

	const key = (event: KeyboardEvent) => {
		const arrows: Record<string, number> = {
			ArrowUp: 0,
			ArrowRight: 1,
			ArrowDown: 2,
			ArrowLeft: 3,
		}
		if (event.key in arrows) {
			event.preventDefault()
			setOpen(true)
			setActive(arrows[event.key]!)
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault()
			if (isOpen() && active() >= 0) choose(active())
			else setOpen((value) => !value)
		} else if (event.key === 'Escape') {
			setOpen(false)
			setActive(-1)
		}
	}

	return (
		<div
			ref={(el) => (root = el)}
			{...stylex.props(s.radial)}
			data-open={isOpen() ? '' : undefined}
		>
			<div {...stylex.props(s.ring)}>
				<For each={ACTIONS}>
					{(action, index) => {
						const Icon = dynamic(() => action.icon)
						return (
							<button
								type="button"
								{...stylex.props(
									s.item,
									index() === 0 && s.up,
									index() === 1 && s.right,
									index() === 2 && s.down,
									index() === 3 && s.left,
								)}
								data-active={active() === index() ? '' : undefined}
								aria-label={action.label}
								tabindex={isOpen() ? 0 : -1}
								aria-hidden={isOpen() ? undefined : 'true'}
								onClick={() => choose(index())}
							>
								<Icon size={16} />
							</button>
						)
					}}
				</For>
				<button
					type="button"
					{...stylex.props(s.pin)}
					aria-label="Pastéis de Belém, actions"
					aria-expanded={isOpen() ? 'true' : 'false'}
					onPointerDown={down}
					onKeyDown={key}
				>
					<IconPin size={16} />
				</button>
			</div>
			<p {...stylex.props(s.caption)} aria-live="polite">
				{isOpen()
					? active() >= 0
						? ACTIONS[active()]!.label
						: 'Swipe toward an action'
					: (result() ?? 'Pastéis de Belém')}
			</p>
		</div>
	)
}
