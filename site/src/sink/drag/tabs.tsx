import type { Component } from 'solid-js'

import {
	IconBraces,
	IconFileCode,
	IconFileCodeCorner,
	IconFileText,
} from '@celados/glaze/icons'
import { kbd } from '@celados/glaze/stylex/kbd'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, success } from '@celados/glaze/tokens/status.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { bindDrag, dragThreshold } from '@ui-sdk/core'
import { scrubTo, stepBy, stepFromKey } from '@ui-sdk/core/number'
import { createSignal, flush, For, onSettled } from 'solid-js'

import { reduced } from './shared'

const canHover = '@media (hover: hover) and (pointer: fine)'

type Glyph = Component<{
	size?: number
	'aria-hidden'?: 'true'
	class?: string
}>

const FILES: Record<
	string,
	{ name: string; icon: Glyph; path: string; line: string }
> = {
	button: {
		name: 'Button.tsx',
		icon: IconFileCode,
		path: 'src/components',
		line: 'export function Button({ tone = "neutral" }) {',
	},
	tokens: {
		name: 'tokens.css',
		icon: IconFileCodeCorner,
		path: 'src/styles',
		line: '--radius-control: 10px;',
	},
	changelog: {
		name: 'CHANGES.md',
		icon: IconFileText,
		path: 'docs',
		line: '## 2.4.0 · Focus rings follow the accent',
	},
	vite: {
		name: 'index.ts',
		icon: IconFileCode,
		path: 'src',
		line: 'export { Button } from "./components/Button"',
	},
	tsconfig: {
		name: 'tsconfig.json',
		icon: IconBraces,
		path: 'app',
		line: '"moduleResolution": "bundler",',
	},
}

type TabDrag = {
	key: string
	left: number
	target: number
	others: string[]
	widths: Record<string, number>
}

const TAB_GAP = 2
const TAB_PAD = 3

const insert = <T,>(others: T[], key: T, at: number) => [
	...others.slice(0, at),
	key,
	...others.slice(at),
]

const nearestIndex = (points: number[], value: number) =>
	points.reduce(
		(best, point, index) =>
			Math.abs(point - value) < Math.abs(points[best] - value) ? index : best,
		0,
	)

const lefts = (order: string[], widths: Record<string, number>) =>
	order.reduce<number[]>(
		(all, _key, index) => [
			...all,
			index ? all[index - 1] + widths[order[index - 1]] + TAB_GAP : 0,
		],
		[],
	)

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		minWidth: 0,
		containerType: 'inline-size',
	},
	scroll: {
		margin: -6,
		padding: 6,
		overflowX: 'auto',
		scrollbarWidth: 'none',
	},
	list: {
		position: 'relative',
		display: 'inline-flex',
		gap: 2,
		height: 38,
		padding: 3,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		verticalAlign: 'top',
		userSelect: 'none',
	},
	tab: {
		position: { default: 'relative', ':is([data-dragging] *)': 'absolute' },
		top: { default: null, ':is([data-dragging] *)': 3 },
		zIndex: {
			default: null,
			':is([data-moving])': 2,
			':focus-visible': 3,
		},
		display: 'inline-flex',
		alignItems: 'center',
		gap: 7,
		flex: 'none',
		height: 32,
		paddingLeft: 9,
		paddingRight: 11,
		borderWidth: 0,
		borderRadius: shape.item,
		backgroundColor: {
			default: 'transparent',
			':is([aria-selected=true])': colors.card,
			':is([data-moving])': colors.card,
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.cardForeground },
			':is([aria-selected=true])': colors.cardForeground,
			':is([data-moving])': colors.cardForeground,
		},
		fontFamily: font.sans,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		whiteSpace: 'nowrap',
		cursor: { default: 'grab', ':is([data-moving])': 'grabbing' },
		touchAction: 'none',
		boxShadow: {
			default: 'none',
			':is([aria-selected=true])': `0 1px 2px color-mix(in oklab, ${colors.cardForeground} 10%, transparent), 0 0 0 1px ${colors.border}`,
			':is([data-moving])': `0 10px 24px -8px color-mix(in oklab, ${colors.cardForeground} 35%, transparent), 0 0 0 1px ${colors.border}`,
		},
		scale: { default: 1, ':is([data-moving])': 1.04 },
		outline: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 1,
		transition: {
			default: `left ${motion.slowDuration} ease-out, background-color ${motion.colorFade}, color ${motion.colorFade}, box-shadow ${motion.moderateDuration}, scale ${motion.moderateDuration}`,
			':is([data-moving])': `box-shadow ${motion.moderateDuration}, scale ${motion.moderateDuration}`,
		},
	},
	tabIcon: {
		flex: 'none',
		color: {
			default: colors.mutedForeground,
			':is([aria-selected=true] *)': brand.accent,
		},
	},
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		paddingBlock: 12,
		paddingInline: 14,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	path: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		minWidth: 0,
		margin: 0,
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
	},
	pathIcon: { flex: 'none', color: brand.accent },
	where: {
		minWidth: 0,
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
	},
	file: { color: colors.cardForeground, fontVariationSettings: font.normal },
	pos: { flex: 'none', marginLeft: 'auto', fontFamily: font.sans },
	line: {
		display: 'flex',
		gap: 14,
		minWidth: 0,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.5,
		whiteSpace: 'nowrap',
	},
	num: { flex: 'none', color: colors.mutedForeground },
	code: {
		minWidth: 0,
		overflow: 'hidden',
		color: colors.cardForeground,
		font: 'inherit',
		textOverflow: 'ellipsis',
	},
	token: {
		color: {
			default: null,
			':is([data-kind=string])': success.text,
			':is([data-kind=key])': danger.text,
		},
	},
	hint: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: '4px 18px',
		margin: 0,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
	},
	keys: { display: 'inline-flex', alignItems: 'center', gap: 2 },
	keysLast: {
		display: {
			default: 'inline-flex',
			'@container (max-width: 420px)': 'none',
		},
	},
	words: { marginLeft: 4 },
})

/** A line of code, with strings and a few keywords tinted. */
function Code(props: { text: string }) {
	type Piece = { text: string; kind?: 'string' | 'key' }
	const pieces = (): Piece[] =>
		props.text.split(/("[^"]*")/).flatMap((piece): Piece[] =>
			piece.startsWith('"')
				? [{ text: piece, kind: 'string' }]
				: piece.split(/\b(export|default|function)\b/).map((word) => ({
						text: word,
						kind: /^(export|default|function)$/.test(word) ? 'key' : undefined,
					})),
		)
	return (
		<code {...stylex.attrs(s.code)}>
			<For each={pieces()}>
				{(piece) => (
					<span {...stylex.attrs(s.token)} data-kind={piece.kind}>
						{piece.text}
					</span>
				)}
			</For>
		</code>
	)
}

/** Drag a tab along the strip; slot edges are snap points and the others slide aside. */
export default function TabsDemo() {
	const [order, setOrder] = createSignal(Object.keys(FILES))
	const [selected, setSelected] = createSignal('button')
	const [drag, setDrag] = createSignal<TabDrag | null>(null)
	const elements = new Map<string, HTMLButtonElement>()
	let stop: (() => void) | undefined
	onSettled(() => () => stop?.())

	// Tabs that changed place slide there, so a drop or an Alt+arrow move settles instead of jumping.
	const settle = (write: () => void) => {
		const was = new Map([...elements].map(([key, el]) => [key, el.offsetLeft]))
		write()
		flush()
		if (reduced()) return
		for (const [key, el] of elements) {
			const from = was.get(key)
			const at = el.offsetLeft
			if (from === undefined || Math.abs(from - at) < 0.5) continue
			el.animate([{ translate: `${from - at}px 0` }, { translate: '0 0' }], {
				duration: 220,
				easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
			})
		}
	}

	const pointerdown = (
		event: PointerEvent & { currentTarget: HTMLButtonElement },
		key: string,
	) => {
		if (event.button !== 0) return
		const current = order()
		const widths = Object.fromEntries(
			current.map((candidate) => [
				candidate,
				elements.get(candidate)!.getBoundingClientRect().width,
			]),
		)
		const others = current.filter((candidate) => candidate !== key)
		const slots = lefts([...others, key], widths)
		const start = lefts(current, widths)[current.indexOf(key)] - event.clientX
		let latest: TabDrag | null = null
		stop?.()
		stop = bindDrag(event.currentTarget, event, {
			threshold: dragThreshold,
			cancelOnEscape: true,
			onMove: ({ x, event: move }) => {
				const { value: left } = scrubTo(
					start + x,
					{
						min: 0,
						max: slots[slots.length - 1],
						step: 1,
						snap: { points: slots, threshold: 12 },
					},
					{ snap: !(move.metaKey || move.ctrlKey) },
				)
				latest = {
					key,
					left,
					target: nearestIndex(slots, left),
					others,
					widths,
				}
				setDrag(latest)
			},
			onEnd: (_end, canceled) => {
				stop = undefined
				const done = latest
				settle(() => {
					if (done && !canceled) {
						setOrder(insert(done.others, done.key, done.target))
					}
					setDrag(null)
				})
			},
		})
	}

	const keydown = (
		event: KeyboardEvent & { currentTarget: HTMLButtonElement },
		key: string,
	) => {
		const dir =
			getComputedStyle(event.currentTarget).direction === 'rtl' ? 'rtl' : 'ltr'
		const move = stepFromKey(event, { arrows: 'horizontal', dir })
		if (!move) return
		event.preventDefault()
		const current = order()
		const index = stepBy(current.indexOf(key), move, {
			min: 0,
			max: current.length - 1,
			step: 1,
		})
		if (event.altKey) {
			settle(() =>
				setOrder(
					insert(
						current.filter((candidate) => candidate !== key),
						key,
						index,
					),
				),
			)
			elements.get(key)?.focus()
			return
		}
		setSelected(current[index])
		elements.get(current[index])?.focus()
	}

	const shown = () => {
		const active = drag()
		return active ? insert(active.others, active.key, active.target) : order()
	}
	const placed = () => {
		const active = drag()
		return active ? lefts(shown(), active.widths) : []
	}
	const file = () => FILES[selected()]
	const PathIcon = dynamic(() => file().icon)
	const TabIcon = (props: { of: string }) => {
		const Icon = dynamic(() => FILES[props.of].icon)
		return <Icon size={14} aria-hidden="true" {...stylex.attrs(s.tabIcon)} />
	}

	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.scroll)}>
				<div
					role="tablist"
					aria-label="Open files"
					{...stylex.attrs(s.list)}
					data-dragging={drag() ? '' : undefined}
					style={(() => {
						const active = drag()
						if (!active) return undefined
						const all = shown()
						return {
							width: `${placed()[all.length - 1] + active.widths[all[all.length - 1]] + TAB_PAD * 2}px`,
						}
					})()}
				>
					<For each={shown()}>
						{(key, index) => (
							<button
								ref={(el) => elements.set(key, el)}
								type="button"
								role="tab"
								id={`dg-tab-${key}`}
								aria-selected={key === selected() ? 'true' : 'false'}
								aria-controls="dg-tab-panel"
								aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
								tabindex={key === selected() ? 0 : -1}
								{...stylex.attrs(s.tab)}
								data-moving={drag()?.key === key ? '' : undefined}
								onPointerDown={(event) => pointerdown(event, key)}
								onKeyDown={(event) => keydown(event, key)}
								onClick={() => setSelected(key)}
								style={(() => {
									const active = drag()
									if (!active) return undefined
									const left =
										active.key === key ? active.left : placed()[index()]
									return { left: `${left + TAB_PAD}px` }
								})()}
							>
								<TabIcon of={key} />
								{FILES[key].name}
							</button>
						)}
					</For>
				</div>
			</div>
			<div
				role="tabpanel"
				id="dg-tab-panel"
				aria-labelledby={`dg-tab-${selected()}`}
				{...stylex.attrs(s.panel)}
			>
				<p {...stylex.attrs(s.path)}>
					<PathIcon
						size={14}
						aria-hidden="true"
						{...stylex.attrs(s.pathIcon)}
					/>
					<span {...stylex.attrs(s.where)}>
						{file().path} /{' '}
						<strong {...stylex.attrs(s.file)}>{file().name}</strong>
					</span>
					<span {...stylex.attrs(s.pos)}>
						Tab {order().indexOf(selected()) + 1} of {order().length}
					</span>
				</p>
				<p {...stylex.attrs(s.line)}>
					<span {...stylex.attrs(s.num)} aria-hidden="true">
						1
					</span>
					<Code text={file().line} />
				</p>
			</div>
			<p {...stylex.attrs(s.hint)}>
				<span {...stylex.attrs(s.keys)}>
					<kbd {...kbd()}>⌘</kbd>
					<span {...stylex.attrs(s.words)}>
						while dragging places a tab freely
					</span>
				</span>
				<span {...stylex.attrs(s.keys, s.keysLast)}>
					<kbd {...kbd()}>⌥</kbd>
					<kbd {...kbd()}>←</kbd>
					<kbd {...kbd()}>→</kbd>
					<span {...stylex.attrs(s.words)}>moves the focused tab</span>
				</span>
			</p>
		</div>
	)
}
