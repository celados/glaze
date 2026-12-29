import { Field, FieldLabel } from '@celados/glaze/field'
import { Select, SelectContent } from '@celados/glaze/select'
import { selectStyle } from '@celados/glaze/stylex/select'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	SelectItem,
	SelectItemText,
	SelectTrigger,
	SelectValue,
} from '@ui-sdk/solid/select'
import { createSignal, For } from 'solid-js'

const rooms = [
	{ value: 'king', label: 'Deluxe king', note: 'City view', price: 289 },
	{ value: 'twin', label: 'Twin garden', note: 'Ground floor', price: 264 },
	{ value: 'suite', label: 'Junior suite', note: 'Soaking tub', price: 412 },
	{
		value: 'loft',
		label: 'Family loft',
		note: 'Sold out',
		price: 455,
		disabled: true,
	},
]

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 250,
	},
	text: { display: 'flex', flexDirection: 'column', minWidth: 0 },
	note: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	price: {
		marginInlineStart: 'auto',
		paddingInlineStart: 12,
		fontVariantNumeric: 'tabular-nums',
		fontVariationSettings: font.semibold,
	},
	row: { minHeight: 44 },
	// The trigger carries the chosen room's price beside its name.
	triggerPrice: { marginInlineStart: 'auto', paddingInlineEnd: 4 },
	total: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		margin: 0,
		paddingTop: 10,
		borderTopWidth: 1,
		borderTopStyle: 'dashed',
		borderTopColor: colors.border,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	sum: {
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
		borderRadius: shape.small,
	},
})

/**
 * Rows carry a note and a price beside the label; a sold-out row stays
 * disabled. The trigger is UI SDK's part on Glaze's select look, since it shows
 * the price too (the styled trigger takes no content).
 */
export default function RoomType() {
	const [room, setRoom] = createSignal<string | null>('king')
	const chosen = () => rooms.find((item) => item.value === room())
	const look = selectStyle()
	return (
		<div {...stylex.attrs(s.root)}>
			<Field name="room">
				<FieldLabel>Room type</FieldLabel>
				<Select items={rooms} value={room()} onValueChange={setRoom}>
					<div {...look.wrapper()}>
						<SelectTrigger {...look.trigger()}>
							<SelectValue {...look.value()} />
							<span {...stylex.attrs(s.price, s.triggerPrice)}>
								{chosen() ? `$${chosen()!.price}` : ''}
							</span>
							<svg
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
								{...look.chevron()}
							>
								<path d="M6 9l6 6 6-6" />
							</svg>
						</SelectTrigger>
					</div>
					<SelectContent>
						<For each={rooms}>
							{(item) => (
								<SelectItem
									value={item.value}
									label={item.label}
									disabled={item.disabled}
									{...look.item(s.row)}
								>
									<span {...look.itemText(s.text)}>
										<SelectItemText>{item.label}</SelectItemText>
										<span {...stylex.attrs(s.note)}>{item.note}</span>
									</span>
									<span {...stylex.attrs(s.price)}>${item.price}</span>
								</SelectItem>
							)}
						</For>
					</SelectContent>
				</Select>
			</Field>
			<p {...stylex.attrs(s.total)}>
				<span>2 nights</span>
				<strong {...stylex.attrs(s.sum)}>
					{chosen() ? `$${chosen()!.price * 2}` : '—'}
				</strong>
			</p>
		</div>
	)
}
