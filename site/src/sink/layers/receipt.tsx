import { IconChevronDown } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { Receipt } from './receipt-plan'

type Line = { item: string; qty: number; price: number }
type Order = { id: string; date: string; status: string; lines: Line[] }

const orders: Order[] = [
	{
		id: '4821',
		date: 'Nov 14',
		status: 'Delivered',
		lines: [
			{ item: 'Ceramic pour-over', qty: 1, price: 38 },
			{ item: 'Paper filters', qty: 2, price: 7.5 },
			{ item: 'Single-origin, 250 g', qty: 1, price: 19 },
		],
	},
	{
		id: '4790',
		date: 'Oct 30',
		status: 'Delivered',
		lines: [
			{ item: 'Gooseneck kettle', qty: 1, price: 64 },
			{ item: 'Descaler', qty: 1, price: 9 },
		],
	},
	{
		id: '4702',
		date: 'Oct 3',
		status: 'Refunded',
		lines: [{ item: 'Burr grinder', qty: 1, price: 129 }],
	},
	{
		id: '4655',
		date: 'Sep 12',
		status: 'Delivered',
		lines: [
			{ item: 'Glass carafe', qty: 1, price: 24 },
			{ item: 'Cork coasters', qty: 4, price: 3 },
		],
	},
]

const money = (amount: number) => `$${amount.toFixed(2)}`
const subtotalOf = (order: Order) =>
	order.lines.reduce((sum, line) => sum + line.qty * line.price, 0)

const open = ':is([data-open] *)'

const s = stylex.create({
	orders: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minHeight: 0,
		overflow: 'auto',
		scrollbarWidth: 'none',
	},
	head: {
		marginBlock: '0 2px',
		marginInline: 2,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	order: {
		flex: 'none',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.background,
	},
	trigger: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		width: '100%',
		paddingBlock: 12,
		paddingInline: 14,
		borderWidth: 0,
		borderRadius: shape.container,
		backgroundColor: 'transparent',
		color: colors.cardForeground,
		fontFamily: font.sans,
		fontSize: typography.fontSize5,
		lineHeight: 1.4,
		textAlign: 'start',
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	text: {
		flex: 1,
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
	},
	id: { fontVariationSettings: font.semibold },
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	refunded: { color: danger.text },
	total: {
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
	},
	caret: {
		flex: 'none',
		color: colors.mutedForeground,
		rotate: { default: '0deg', [open]: '180deg' },
		transitionProperty: 'rotate',
		transitionDuration: motion.slowDuration,
		transitionTimingFunction: 'ease-out',
	},
	panel: {
		// bindPanel writes the measured height to --ly-panel on the element.
		height: {
			default: 'var(--ly-panel)',
			':is([data-starting-style], [data-ending-style])': 0,
		},
		overflow: 'hidden',
		opacity: {
			default: 1,
			':is([data-starting-style], [data-ending-style])': 0,
		},
		transitionProperty: 'height, opacity',
		transitionDuration: '280ms',
		transitionTimingFunction: 'ease-out',
	},
	lines: {
		marginBlock: '0 12px',
		marginInline: 14,
		paddingTop: 10,
		borderTopWidth: 1,
		borderTopStyle: 'dashed',
		borderTopColor: colors.border,
		fontSize: typography.fontSize4,
	},
	line: {
		display: 'flex',
		justifyContent: 'space-between',
		gap: 12,
		paddingBlock: 3,
	},
	sum: { fontSize: typography.fontSize3 },
	firstSum: {
		marginTop: 6,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	totalLine: { fontVariationSettings: font.semibold },
	dt: { minWidth: 0, color: colors.mutedForeground },
	dtStrong: { color: colors.cardForeground },
	dd: { margin: 0, fontVariantNumeric: 'tabular-nums' },
	qty: { color: colors.mutedForeground, opacity: 0.8 },
})

function Sum(props: {
	label: string
	amount: number
	first?: boolean
	total?: boolean
}) {
	return (
		<div
			{...stylex.attrs(
				s.line,
				!props.total && s.sum,
				props.first && s.firstSum,
				props.total && s.totalLine,
			)}
		>
			<dt {...stylex.attrs(s.dt, props.total && s.dtStrong)}>{props.label}</dt>
			<dd {...stylex.attrs(s.dd)}>{money(props.amount)}</dd>
		</div>
	)
}

/** Each order is a disclosure whose panel animates to its own measured height. */
export default function Receipts() {
	return (
		<div {...stylex.attrs(s.orders)}>
			<p {...stylex.attrs(s.head)}>Orders</p>
			<For each={orders}>
				{(order, index) => (
					<Receipt.Root defaultOpen={index() === 0}>
						<section {...stylex.attrs(s.order)}>
							<Receipt.Trigger {...stylex.attrs(s.trigger)}>
								<span {...stylex.attrs(s.text)}>
									<span {...stylex.attrs(s.id)}>Order #{order.id}</span>
									<span {...stylex.attrs(s.meta)}>
										{order.date} ·{' '}
										<span
											{...stylex.attrs(
												order.status === 'Refunded' && s.refunded,
											)}
										>
											{order.status}
										</span>
									</span>
								</span>
								<span {...stylex.attrs(s.total)}>
									{money(subtotalOf(order) * 1.08)}
								</span>
								<IconChevronDown
									size={14}
									aria-hidden="true"
									{...stylex.attrs(s.caret)}
								/>
							</Receipt.Trigger>
							<Receipt.Panel {...stylex.attrs(s.panel)}>
								<dl {...stylex.attrs(s.lines)}>
									<For each={order.lines}>
										{(line) => (
											<div {...stylex.attrs(s.line)}>
												<dt {...stylex.attrs(s.dt)}>
													{line.item}
													<Show when={line.qty > 1}>
														<span {...stylex.attrs(s.qty)}> × {line.qty}</span>
													</Show>
												</dt>
												<dd {...stylex.attrs(s.dd)}>
													{money(line.qty * line.price)}
												</dd>
											</div>
										)}
									</For>
									<Sum label="Subtotal" amount={subtotalOf(order)} first />
									<Sum label="Tax" amount={subtotalOf(order) * 0.08} />
									<Sum label="Total" amount={subtotalOf(order) * 1.08} total />
								</dl>
							</Receipt.Panel>
						</section>
					</Receipt.Root>
				)}
			</For>
		</div>
	)
}
