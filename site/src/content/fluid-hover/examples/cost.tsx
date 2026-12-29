import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	fluidHoverHighlight,
	fluidHoverItem,
	fluidHoverList,
} from '@celados/glaze/stylex/fluid-hover'
import { text } from '@celados/glaze/stylex/text'
import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: '100%',
		maxWidth: 448,
	},
	frame: {
		boxSizing: 'border-box',
		width: '100%',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		padding: 8,
	},
	// The list scrolls in a ScrollArea.
	scroll: { display: 'flex', flexDirection: 'column', maxHeight: 256 },
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
	row: {
		display: 'flex',
		alignItems: 'center',
		flexShrink: 0,
		width: '100%',
		height: size.control,
		paddingInline: 12,
		borderStyle: 'none',
		borderRadius: shape.item,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		textAlign: 'start',
		cursor: 'pointer',
	},
	stats: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
		columnGap: 16,
		width: '100%',
	},
	stat: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 2,
		textAlign: 'center',
	},
	value: { fontFamily: font.mono, fontVariantNumeric: 'tabular-nums' },
	hint: { fontSize: 11, lineHeight: '14px' },
})

const rows = Array.from(
	{ length: 200 },
	(_, i) => `Message ${String(i + 1).padStart(3, '0')}`,
)
/** One frame at 60Hz, the budget every move has to fit in. */
const budget = 1000 / 60

function Stat(props: { value: string; label: string; hint: string }) {
	return (
		<div {...stylex.attrs(s.stat)}>
			<span {...text({}, s.value)}>{props.value}</span>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<span {...text({ role: 'caption', tone: 'muted' }, s.hint)}>
				{props.hint}
			</span>
		</div>
	)
}

export default function FluidHoverCost() {
	const [moves, setMoves] = createSignal(0)
	const [longest, setLongest] = createSignal(0)
	const [layoutWrites, setLayoutWrites] = createSignal(0)
	let list: HTMLDivElement | undefined
	let inside = false
	// Every frame: the longest frame while the pointer is inside, and whether
	// the highlight's box (not its transform) was written.
	onSettled(() => {
		let raf = 0
		let last = performance.now()
		let prev = ''
		let max = 0
		const tick = () => {
			raf = requestAnimationFrame(tick)
			const now = performance.now()
			if (inside && now - last > max) {
				max = now - last
				setLongest(max)
			}
			last = now
			const highlight = list?.querySelector<HTMLElement>(
				'[data-slot="fluid-hover-highlight"]',
			)
			if (!highlight) return
			const box = `${highlight.style.top}|${highlight.style.left}|${highlight.style.width}|${highlight.style.height}`
			if (prev && box !== prev) setLayoutWrites((n) => n + 1)
			prev = box
		}
		raf = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(raf)
	})
	return (
		<div {...stylex.attrs(s.demo)}>
			<div {...stylex.attrs(s.frame)}>
				<ScrollArea styles={s.scroll}>
					<ScrollAreaViewport styles={s.fill}>
						<ScrollAreaContent>
							<div
								ref={motion((el) => {
									list = el
									return attachFluidHover(el, {
										highlight: fluidHoverHighlight(),
									})
								})}
								onPointerEnter={() => (inside = true)}
								onPointerLeave={() => (inside = false)}
								onPointerMove={() => setMoves((n) => n + 1)}
								{...fluidHoverList(s.list)}
							>
								<For each={rows}>
									{(label, index) => (
										<button type="button" {...fluidHoverItem(index(), s.row)}>
											{label}
										</button>
									)}
								</For>
							</div>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</div>
			<div {...stylex.attrs(s.stats)}>
				<Stat
					value={String(moves())}
					label="moves"
					hint="counts as you hover"
				/>
				<Stat
					value={`${longest().toFixed(1)} ms`}
					label="longest frame"
					hint={`everything included, budget ${budget.toFixed(1)} ms`}
				/>
				<Stat
					value={String(layoutWrites())}
					label="layout writes"
					hint="a top/left animation writes 1 every frame"
				/>
			</div>
		</div>
	)
}
