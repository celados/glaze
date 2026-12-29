import { text } from '@celados/glaze/stylex/text'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

const s = stylex.create({
	pair: {
		display: 'grid',
		gridTemplateColumns: {
			default: '1fr',
			'@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
		},
		gap: 20,
		width: '100%',
		maxWidth: 576,
	},
	specimen: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		minWidth: 0,
	},
	frame: {
		position: 'relative',
		boxSizing: 'border-box',
		width: '100%',
		padding: 4,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		height: 36,
		paddingInline: 8,
		whiteSpace: 'nowrap',
	},
	proportional: { fontVariantNumeric: 'normal' },
	tabular: { fontVariantNumeric: 'tabular-nums' },
	sizer: {
		position: 'absolute',
		visibility: 'hidden',
		whiteSpace: 'nowrap',
		insetInlineStart: 0,
		top: 0,
	},
	caption: { textAlign: 'center' },
})

const from = 10
const to = 48
const label = (n: number) => `Installed ${n} of ${to} components`

/** A row whose count climbs; measures how far its line drifts over the run. */
function CountRow(props: {
	tabular: boolean
	count: number
	onDrift: (px: number) => void
}) {
	let sizer: HTMLSpanElement | undefined
	onSettled(() => {
		let live = true
		void document.fonts.ready.then(() => {
			if (!live || !sizer) return
			const widths: number[] = []
			for (let n = from; n <= to; n++) {
				sizer.textContent = label(n)
				widths.push(sizer.getBoundingClientRect().width)
			}
			props.onDrift(Math.max(...widths) - Math.min(...widths))
		})
		return () => {
			live = false
		}
	})
	const numerals = () => (props.tabular ? s.tabular : s.proportional)
	return (
		<div {...stylex.props(s.frame)}>
			<div {...text({}, s.row, numerals())}>{label(props.count)}</div>
			<span
				ref={(el) => (sizer = el)}
				aria-hidden="true"
				{...text({}, s.sizer, numerals())}
			/>
		</div>
	)
}

const drift = (px: number | null) =>
	px === null ? '' : px < 0.25 ? ': holds still' : `: drifts ${px.toFixed(1)}px`

export default function TypographyNumbers() {
	const [count, setCount] = createSignal(to)
	let held = false
	const [proportional, setProportional] = createSignal<number | null>(null)
	const [tabular, setTabular] = createSignal<number | null>(null)
	// The count climbs in both rows at once and holds while the pointer is
	// inside, so a frame can be read. Reduced motion shows the last count.
	onSettled(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
		let tick = 0
		const id = setInterval(() => {
			if (held) return
			tick = (tick + 1) % (to - from + 11)
			setCount(Math.min(from + tick, to))
		}, 120)
		return () => clearInterval(id)
	})
	return (
		<div
			{...stylex.props(s.pair)}
			onPointerEnter={() => (held = true)}
			onPointerLeave={() => (held = false)}
		>
			<div {...stylex.props(s.specimen)}>
				<CountRow tabular={false} count={count()} onDrift={setProportional} />
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">❌</span> Proportional digits
					{drift(proportional())}
				</span>
			</div>
			<div {...stylex.props(s.specimen)}>
				<CountRow tabular count={count()} onDrift={setTabular} />
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">✅</span> Tabular digits{drift(tabular())}
				</span>
			</div>
		</div>
	)
}
