import { IconPin, IconRefreshCw } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	shape,
	typography,
	motion,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindDrag } from '@ui-sdk/core'
import { rubberBand } from '@ui-sdk/core/gesture'
import { createSignal, For, onCleanup } from 'solid-js'

import { runSpring } from './shared'

const NEARBY = [
	{ name: 'Café Lumen', far: '120 m' },
	{ name: 'Tram 28 stop', far: '240 m' },
	{ name: 'Jardim da Estrela', far: '450 m' },
]
const FRESH = [
	{ name: 'Feira da Ladra', far: '80 m' },
	{ name: 'LX Factory', far: '300 m' },
	{ name: 'Mercado de Campo de Ourique', far: '520 m' },
]
const PULL_AT = 44

const pop = stylex.keyframes({ from: { opacity: 0, scale: 0.85 } })
const spin = stylex.keyframes({ to: { rotate: '360deg' } })

const s = stylex.create({
	pull: {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		maxWidth: 250,
		height: 176,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingBlock: '8px 6px',
		paddingInline: '14px 8px',
	},
	title: { fontVariationSettings: font.semibold },
	refresh: {
		display: 'grid',
		placeItems: 'center',
		width: 28,
		height: 28,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.item,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: 'transparent',
				'@media (hover: hover) and (pointer: fine)': colors.hover,
			},
		},
		color: colors.mutedForeground,
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
	},
	viewport: { position: 'relative', flex: 1, minHeight: 0 },
	indicator: {
		position: 'absolute',
		insetInline: 0,
		top: 0,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		height: 44,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: {
			default: colors.mutedForeground,
			':is([data-phase="ready"])': brand.accent,
		},
	},
	// The arrow turns with the pull (`--pull-progress`, written by the drag).
	arrow: {
		rotate: 'calc(var(--pull-progress, 0) * 270deg)',
		animationName: { default: null, ':is([data-phase="refreshing"] *)': spin },
		animationDuration: '700ms',
		animationTimingFunction: 'linear',
		animationIterationCount: 'infinite',
	},
	sheet: {
		position: 'relative',
		height: '100%',
		paddingBlock: '6px 0',
		paddingInline: 6,
		borderRadius: '14px 14px 0 0',
		backgroundColor: colors.card,
		boxShadow: `0 -1px 0 ${colors.border}`,
		translate: '0 var(--pull, 0px)',
		cursor: { default: 'grab', ':active': 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
	},
	grabber: {
		display: 'block',
		width: 32,
		height: 4,
		marginInline: 'auto',
		marginBottom: 4,
		borderRadius: 4,
		backgroundColor: colors.border,
	},
	list: { margin: 0, padding: 0, listStyle: 'none' },
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 32,
		paddingInline: 8,
		fontSize: typography.fontSize4,
		animationName: pop,
		animationDuration: motion.slowSpringDuration,
		animationTimingFunction: motion.slowSpringEasing,
	},
	next: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	pin: { flex: 'none', color: brand.accent },
	name: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	far: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		color: colors.mutedForeground,
	},
})

/** Pull the list down past the line and let go to refresh; it resists the farther it goes. The button refreshes too. */
export default function PullToRefresh() {
	const [rows, setRows] = createSignal(NEARBY)
	const [phase, setPhase] = createSignal<'idle' | 'ready' | 'refreshing'>(
		'idle',
	)
	const [updated, setUpdated] = createSignal('Updated 4 min ago')
	let sheet: HTMLDivElement | undefined
	let indicator: HTMLDivElement | undefined
	let offset = 0
	let cancel = () => {}
	let stop: (() => void) | undefined
	let timer = 0
	let fresh = 0
	onCleanup(() => {
		cancel()
		stop?.()
		clearTimeout(timer)
	})

	// The offset is written straight to the elements, never into a signal.
	const paint = (y: number) => {
		offset = y
		sheet?.style.setProperty('--pull', `${y}px`)
		indicator?.style.setProperty(
			'--pull-progress',
			String(Math.min(y / PULL_AT, 1)),
		)
	}
	const springTo = (y: number, done?: () => void) => {
		cancel()
		cancel = runSpring(
			{ x: 0, y: offset },
			{ x: 0, y },
			{ x: 0, y: 0 },
			(p) => paint(p.y),
			done,
			{ response: 0.35, damping: 0.9 },
		)
	}
	const refresh = () => {
		setPhase('refreshing')
		springTo(PULL_AT)
		clearTimeout(timer)
		timer = window.setTimeout(() => {
			const next = FRESH[fresh++ % FRESH.length]!
			setRows((current) =>
				[next, ...current.filter((row) => row.name !== next.name)].slice(0, 3),
			)
			setUpdated('Updated just now')
			setPhase('idle')
			springTo(0)
		}, 900)
	}

	const down = (event: PointerEvent) => {
		if (event.button !== 0 || phase() === 'refreshing') return
		cancel()
		const el = event.currentTarget as HTMLDivElement
		const startY = event.clientY
		const height = el.clientHeight
		stop?.()
		stop = bindDrag(el, event, {
			threshold: 2,
			cancelOnEscape: true,
			onMove: ({ y }) => {
				const shown = rubberBand(Math.max(0, y - startY), height)
				paint(shown)
				setPhase(shown >= PULL_AT ? 'ready' : 'idle')
			},
			onEnd: (_event, canceled) => {
				if (!canceled && offset >= PULL_AT) {
					refresh()
				} else {
					setPhase('idle')
					springTo(0)
				}
			},
		})
	}

	return (
		<div {...stylex.attrs(s.pull)}>
			<header {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(s.title)}>Nearby</span>
				<button
					type="button"
					{...stylex.attrs(s.refresh)}
					aria-label="Refresh"
					onClick={refresh}
					disabled={phase() === 'refreshing'}
				>
					<IconRefreshCw size={16} />
				</button>
			</header>
			<div {...stylex.attrs(s.viewport)}>
				<div
					ref={(el) => (indicator = el)}
					{...stylex.attrs(s.indicator)}
					data-phase={phase()}
					aria-live="polite"
				>
					<IconRefreshCw
						size={16}
						aria-hidden="true"
						{...stylex.attrs(s.arrow)}
					/>
					<span>
						{phase() === 'refreshing'
							? 'Refreshing'
							: phase() === 'ready'
								? 'Release to refresh'
								: updated()}
					</span>
				</div>
				<div
					ref={(el) => (sheet = el)}
					{...stylex.attrs(s.sheet)}
					onPointerDown={down}
					data-phase={phase()}
				>
					<span aria-hidden="true" {...stylex.attrs(s.grabber)} />
					<ul {...stylex.attrs(s.list)}>
						<For each={rows()}>
							{(row, index) => (
								<li {...stylex.attrs(s.row, index() > 0 && s.next)}>
									<IconPin
										size={16}
										aria-hidden="true"
										{...stylex.attrs(s.pin)}
									/>
									<span {...stylex.attrs(s.name)}>{row.name}</span>
									<span {...stylex.attrs(s.far)}>{row.far}</span>
								</li>
							)}
						</For>
					</ul>
				</div>
			</div>
		</div>
	)
}
