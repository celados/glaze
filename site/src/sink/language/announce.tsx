import { IconRepeat } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { animateIn, animateOut, announce } from '@ui-sdk/core'
import { formatNumber } from '@ui-sdk/core/number'
import { createSignal, For, onSettled, Show } from 'solid-js'

const RATE = 10.38
const AMOUNTS = [50, 100, 250]

const money = (value: number, currency: string) =>
	formatNumber(value, 'en-GB', {
		style: 'currency',
		currency,
		maximumFractionDigits: 0,
	})
const converted = (value: number, pounds: boolean) =>
	pounds ? value * RATE : value / RATE

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 250,
	},
	value: {
		margin: 0,
		fontSize: 40,
		lineHeight: 1,
		letterSpacing: '-0.01em',
		fontVariantNumeric: 'tabular-nums',
	},
	from: {
		display: 'block',
		marginTop: 4,
		fontSize: typography.fontSize3,
		letterSpacing: 0,
		color: colors.mutedForeground,
	},
	controls: { display: 'flex', gap: 4 },
	amount: { flex: 1, paddingInline: 0 },
	log: {
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	head: {
		display: 'flex',
		justifyContent: 'space-between',
		alignItems: 'center',
		minHeight: 18,
		marginBlock: '0 4px',
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	lines: {
		display: 'flex',
		flexDirection: 'column',
		gap: 3,
		minHeight: 36,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	line: {
		position: 'relative',
		paddingInlineStart: 12,
		fontSize: typography.fontSize3,
		lineHeight: 1.35,
		color: colors.mutedForeground,
		opacity: {
			default: 1,
			':is([data-starting-style], [data-ending-style])': 0,
		},
		transform: {
			default: null,
			':is([data-starting-style])': 'translateY(4px)',
			':is([data-ending-style])': 'translateY(-3px)',
		},
		transitionProperty: {
			default: 'opacity, transform',
			'@media (prefers-reduced-motion: reduce)': 'none',
		},
		transitionDuration: motion.slowDuration,
		transitionTimingFunction: 'ease-out',
	},
	latest: { color: colors.cardForeground },
	bullet: {
		position: 'absolute',
		insetInlineStart: 0,
		top: 6,
		width: 5,
		height: 5,
		borderRadius: shape.round,
		backgroundColor: brand.accent,
	},
	empty: { fontSize: typography.fontSize3, color: colors.mutedForeground },
})

function LogLine(props: { text: string; latest: boolean }) {
	let el: HTMLLIElement | undefined
	onSettled(() => {
		if (el) return animateIn(el)
	})
	return (
		<li
			ref={el}
			data-line=""
			{...stylex.props(s.line, props.latest && s.latest)}
		>
			<span aria-hidden="true" {...stylex.props(s.bullet)} />
			{props.text}
		</li>
	)
}

/** Each conversion is announced to a screen reader; the log shows what it heard. */
export default function Announce() {
	const [fromPounds, setFromPounds] = createSignal(true)
	const [amount, setAmount] = createSignal(100)
	const [log, setLog] = createSignal<{ id: number; text: string }[]>([])
	let list: HTMLUListElement | undefined
	let nextId = 0

	const from = () => (fromPounds() ? 'GBP' : 'HKD')
	const to = () => (fromPounds() ? 'HKD' : 'GBP')

	function say(value: number, pounds: boolean) {
		const text = `${money(value, pounds ? 'GBP' : 'HKD')} is about ${money(converted(value, pounds), pounds ? 'HKD' : 'GBP')}`
		announce(text)
		nextId += 1
		const id = nextId
		setLog((lines) => [...lines, { id, text }].slice(-2))
	}

	function clear() {
		const lines = [...(list?.children ?? [])].filter(
			(line): line is HTMLElement =>
				line instanceof HTMLElement && line.dataset.line === '',
		)
		let left = lines.length
		if (!left) return
		for (const line of lines) {
			animateOut(line, () => {
				left -= 1
				if (!left) setLog([])
			})
		}
	}

	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.value)}>
				{money(converted(amount(), fromPounds()), to())}
				<span {...stylex.props(s.from)}>from {money(amount(), from())}</span>
			</p>
			<div {...stylex.props(s.controls)}>
				<For each={AMOUNTS}>
					{(value) => (
						<button
							type="button"
							aria-pressed={value === amount() ? 'true' : 'false'}
							onClick={() => {
								setAmount(value)
								say(value, fromPounds())
							}}
							{...button(
								{
									variant: value === amount() ? 'primary' : 'secondary',
									size: 'compact',
								},
								s.amount,
							)}
						>
							{money(value, from())}
						</button>
					)}
				</For>
				<button
					type="button"
					aria-label={`Convert from ${to()} instead`}
					onClick={() => {
						const pounds = !fromPounds()
						setFromPounds(pounds)
						say(amount(), pounds)
					}}
					{...button({ variant: 'tertiary', size: 'compact', iconOnly: true })}
				>
					<IconRepeat aria-hidden="true" {...buttonStyle().icon()} />
				</button>
			</div>
			<div {...stylex.props(s.log)}>
				<p {...stylex.props(s.head)}>
					<span>Screen reader hears</span>
					<Show when={log().length}>
						<button
							type="button"
							onClick={clear}
							{...button({ variant: 'link', size: 'compact' })}
						>
							Clear
						</button>
					</Show>
				</p>
				<ul ref={list} {...stylex.props(s.lines)}>
					<For each={log()} keyed={(line) => line.id}>
						{(line, index) => (
							<LogLine
								text={line().text}
								latest={index() === log().length - 1}
							/>
						)}
					</For>
					<Show when={!log().length}>
						<li {...stylex.props(s.empty)}>Press an amount to hear it</li>
					</Show>
				</ul>
			</div>
		</div>
	)
}
