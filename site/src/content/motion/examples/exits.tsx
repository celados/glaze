import { button } from '@celados/glaze/stylex/button'
import { text } from '@celados/glaze/stylex/text'
import {
	colors,
	font,
	media,
	motion,
	shape,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const ink = (percent: number) =>
	`color-mix(in srgb, ${colors.foreground} ${percent}%, transparent)`

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: '100%',
		maxWidth: 672,
	},
	grid: {
		display: 'grid',
		gridTemplateColumns: {
			default: '1fr',
			'@media (min-width: 640px)': '1fr 1fr',
		},
		gap: 20,
		width: '100%',
	},
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	frame: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: '100%',
		height: 200,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.background,
	},
	// Both open on the slow spring; the close is what differs.
	backdrop: {
		position: 'absolute',
		inset: 0,
		backgroundColor: ink(5),
		transitionProperty: 'opacity',
	},
	card: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '80%',
		padding: 16,
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow:
			'0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
		transitionProperty: 'opacity, transform',
	},
	open: {
		opacity: 1,
		transform: 'scale(1)',
		transitionDuration: motion.slowSpringDuration,
		transitionTimingFunction: motion.slowSpringEasing,
	},
	closed: {
		opacity: 0,
		transform: { default: 'scale(0.95)', [media.reduced]: 'none' },
	},
	// ❌ The close takes as long as the open: 0.4s.
	same: { transitionDuration: '0.4s', transitionTimingFunction: 'ease' },
	// ✅ The close is the tier's exit tween: 0.16s, ease-out.
	faster: {
		transitionDuration: `calc(${motion.slowExit} * 1s)`,
		transitionTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
	},
	close: {
		position: 'absolute',
		top: 12,
		right: 12,
		width: 16,
		height: 16,
		borderRadius: '50%',
		backgroundColor: ink(10),
	},
	bar: { height: 8, borderRadius: 9999, backgroundColor: ink(6) },
	title: { height: 12, width: '50%', backgroundColor: ink(10) },
	first: { marginTop: 4 },
	short: { width: '40%' },
	footer: {
		display: 'flex',
		justifyContent: 'flex-end',
		gap: 8,
		marginTop: 12,
	},
	action: {
		width: 64,
		height: 24,
		borderRadius: shape.item,
		backgroundColor: ink(10),
	},
	label: { textAlign: 'center' },
	mono: { fontFamily: font.mono },
	hint: { margin: 0, textAlign: 'center' },
})

function Modal(props: { open: boolean; exit: stylex.StyleXStyles }) {
	const state = () => (props.open ? s.open : [s.closed, props.exit])
	return (
		<div aria-hidden="true" {...stylex.attrs(s.frame)}>
			<div {...stylex.attrs(s.backdrop, state())} />
			<div {...stylex.attrs(s.card, state())}>
				<div {...stylex.attrs(s.close)} />
				<div {...stylex.attrs(s.bar, s.title)} />
				<div {...stylex.attrs(s.bar, s.first)} />
				<div {...stylex.attrs(s.bar)} />
				<div {...stylex.attrs(s.bar, s.short)} />
				<div {...stylex.attrs(s.footer)}>
					<div {...stylex.attrs(s.action)} />
					<div {...stylex.attrs(s.action)} />
				</div>
			</div>
		</div>
	)
}

function Side(props: {
	exit: stylex.StyleXStyles
	speed: string
	children: string
}) {
	// Each side on its own: toggle one, then the other, and feel the
	// difference back to back.
	const [open, setOpen] = createSignal(false)
	return (
		<div {...stylex.attrs(s.column)}>
			<Modal open={open()} exit={props.exit} />
			<button
				type="button"
				aria-label={`Toggle the modal with the ${props.speed} exit speed`}
				onClick={() => setOpen((value) => !value)}
				{...button({ variant: 'secondary', size: 'compact' })}
			>
				Toggle modal
			</button>
			<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
				{props.children}
			</span>
		</div>
	)
}

export default function MotionExits() {
	return (
		<div {...stylex.attrs(s.demo)}>
			<div {...stylex.attrs(s.grid)}>
				<Side exit={s.same} speed="same">
					❌ Same exit time — drags on the way out
				</Side>
				<Side exit={s.faster} speed="faster">
					✅ Faster exit — gone a tier quicker
				</Side>
			</div>
			<p {...text({ role: 'caption', tone: 'muted' }, s.hint)}>
				Toggle one, then the other — both open on{' '}
				<span {...stylex.attrs(s.mono)}>spring.slow</span>; only the close
				differs.
			</p>
		</div>
	)
}
