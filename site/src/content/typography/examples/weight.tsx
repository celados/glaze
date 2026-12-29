import { text } from '@celados/glaze/stylex/text'
import { colors, font, shape } from '@celados/glaze/tokens.stylex'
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
	item: {
		display: 'flex',
		alignItems: 'center',
		width: '100%',
		height: 36,
		paddingInline: 8,
		borderWidth: 0,
		borderRadius: shape.bg,
		backgroundColor: 'transparent',
		color: colors.mutedForeground,
		cursor: 'pointer',
		whiteSpace: 'nowrap',
	},
	on: { backgroundColor: colors.active, color: colors.foreground },
	sizer: {
		position: 'absolute',
		visibility: 'hidden',
		whiteSpace: 'nowrap',
		insetInlineStart: 0,
		top: 0,
	},
	weight: (settings: string) => ({ fontVariationSettings: settings }),
	caption: { textAlign: 'center' },
})

const label = 'Open the settings dialog'

/** A menu row that turns semibold when picked, with both widths measured. */
function Item(props: {
	settings: readonly [string, string]
	selected: boolean
	onToggle: () => void
	onDelta: (px: number) => void
}) {
	let off: HTMLSpanElement | undefined
	let on: HTMLSpanElement | undefined
	onSettled(() => {
		let live = true
		void document.fonts.ready.then(() => {
			if (!live || !off || !on) return
			props.onDelta(
				on.getBoundingClientRect().width - off.getBoundingClientRect().width,
			)
		})
		return () => {
			live = false
		}
	})
	return (
		<div {...stylex.props(s.frame)}>
			<button
				type="button"
				aria-pressed={props.selected ? 'true' : 'false'}
				onClick={() => props.onToggle()}
				{...text({}, s.item, props.selected && s.on)}
			>
				<span
					{...stylex.props(s.weight(props.settings[props.selected ? 1 : 0]))}
				>
					{label}
				</span>
			</button>
			<span
				ref={(el) => (off = el)}
				aria-hidden="true"
				{...text({}, s.sizer, s.weight(props.settings[0]))}
			>
				{label}
			</span>
			<span
				ref={(el) => (on = el)}
				aria-hidden="true"
				{...text({}, s.sizer, s.weight(props.settings[1]))}
			>
				{label}
			</span>
		</div>
	)
}

const wider = (px: number | null) =>
	px === null
		? ''
		: Math.abs(px) < 0.25
			? ': same width'
			: `: ${Math.abs(px).toFixed(1)}px wider`

export default function TypographyWeight() {
	const [selected, setSelected] = createSignal(true)
	const [plain, setPlain] = createSignal<number | null>(null)
	const [paired, setPaired] = createSignal<number | null>(null)
	const toggle = () => setSelected((value) => !value)
	return (
		<div {...stylex.props(s.pair)}>
			<div {...stylex.props(s.specimen)}>
				<Item
					settings={["'wght' 400", "'wght' 550"]}
					selected={selected()}
					onToggle={toggle}
					onDelta={setPlain}
				/>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">❌</span> Weight only{wider(plain())}
				</span>
			</div>
			<div {...stylex.props(s.specimen)}>
				<Item
					settings={[font.normal, font.semibold]}
					selected={selected()}
					onToggle={toggle}
					onDelta={setPaired}
				/>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">✅</span> Weight + optical size
					{wider(paired())}
				</span>
			</div>
		</div>
	)
}
