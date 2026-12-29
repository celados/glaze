import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import {
	fluidHoverHighlight,
	fluidHoverItem,
	fluidHoverList,
} from '@celados/glaze/stylex/fluid-hover'
import { Switch } from '@celados/glaze/switch'
import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: '100%',
		maxWidth: 384,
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
		gap: 4,
		paddingInline: 8,
		paddingBlock: 24,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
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
	overlay: { position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' },
	// Where the highlight flips: halfway between two row centers.
	boundary: {
		position: 'absolute',
		insetInline: 8,
		borderTopWidth: 1,
		borderTopStyle: 'dashed',
		borderTopColor: colors.border,
	},
	cursor: {
		position: 'absolute',
		insetInline: 8,
		height: 1,
		backgroundColor: colors.ring,
		opacity: 0.7,
	},
	rail: { position: 'absolute', insetBlock: 0, insetInlineEnd: 20, width: 0 },
	dot: {
		position: 'absolute',
		insetInlineStart: 0,
		width: 8,
		height: 8,
		borderRadius: shape.round,
		backgroundColor: colors.border,
		transform: 'translate(-50%, -50%)',
	},
	winner: { backgroundColor: colors.ring },
	reach: {
		position: 'absolute',
		insetInlineStart: 0,
		width: 1,
		backgroundColor: colors.ring,
		transform: 'translateX(-50%)',
	},
	distance: {
		position: 'absolute',
		insetInlineEnd: 8,
		transform: 'translateY(-50%)',
		whiteSpace: 'nowrap',
		fontFamily: font.mono,
		fontSize: 11,
		lineHeight: '14px',
		color: colors.foreground,
	},
	at: (top: number) => ({ top }),
	span: (top: number, height: number) => ({ top, height }),
})

const rows = ['Inbox', 'Drafts', 'Sent', 'Archive', 'Trash']

export default function FluidHoverShowTheMath() {
	const [showMath, setShowMath] = createSignal(true)
	const [active, setActive] = createSignal<number | null>(null)
	const [cursorY, setCursorY] = createSignal<number | null>(null)
	const [centers, setCenters] = createSignal<number[]>([])
	const boundaries = () =>
		centers()
			.slice(1)
			.map((center, i) => (center + centers()[i]!) / 2)
	const winner = () => {
		const index = active()
		return index === null ? null : (centers()[index] ?? null)
	}
	const measure = (list: HTMLElement, clientY: number) => {
		const rowEls = list.querySelectorAll<HTMLElement>(
			'[data-fluid-hover-index]',
		)
		setCenters(
			Array.from(rowEls, (row) => row.offsetTop + row.offsetHeight / 2),
		)
		setCursorY(clientY - list.getBoundingClientRect().top)
	}
	return (
		<div {...stylex.props(s.demo)}>
			<div {...stylex.props(s.frame)}>
				<div
					ref={motion((list) =>
						attachFluidHover(list, {
							nearest: true,
							highlight: fluidHoverHighlight(),
							onActiveChange: setActive,
						}),
					)}
					onPointerMove={(event) => measure(event.currentTarget, event.clientY)}
					onPointerLeave={() => setCursorY(null)}
					{...fluidHoverList(s.list)}
				>
					<For each={rows}>
						{(label, index) => (
							<button type="button" {...fluidHoverItem(index(), s.row)}>
								{label}
							</button>
						)}
					</For>
					<Show when={showMath()}>
						<div aria-hidden="true" {...stylex.props(s.overlay)}>
							<For each={boundaries()}>
								{(y) => <div {...stylex.props(s.boundary, s.at(y))} />}
							</For>
							<Show when={cursorY()}>
								{(y) => <div {...stylex.props(s.cursor, s.at(y()))} />}
							</Show>
							<div {...stylex.props(s.rail)}>
								<For each={centers()}>
									{(center, i) => (
										<div
											{...stylex.props(
												s.dot,
												i() === active() && s.winner,
												s.at(center),
											)}
										/>
									)}
								</For>
								<Show when={cursorY() !== null && winner() !== null}>
									<div
										{...stylex.props(
											s.reach,
											s.span(
												Math.min(cursorY()!, winner()!),
												Math.abs(cursorY()! - winner()!),
											),
										)}
									/>
									<span
										{...stylex.props(
											s.distance,
											s.at((cursorY()! + winner()!) / 2),
										)}
									>
										{Math.round(Math.abs(cursorY()! - winner()!))}px
									</span>
								</Show>
							</div>
						</div>
					</Show>
				</div>
			</div>
			<Switch
				label="Show the math"
				checked={showMath()}
				onCheckedChange={setShowMath}
			/>
		</div>
	)
}
