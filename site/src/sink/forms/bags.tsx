import { Checkbox } from '@celados/glaze/checkbox'
import { IconBox } from '@celados/glaze/icons'
import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@celados/glaze/number-input'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 262,
	},
	row: { display: 'flex', alignItems: 'center', gap: 10 },
	icon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 32,
		height: 32,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		color: brand.accent,
	},
	text: {
		display: 'flex',
		flexDirection: 'column',
		flex: 1,
		minWidth: 0,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	sub: {
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
	},
	stepper: { width: 104 },
	check: { flex: 1, minWidth: 0 },
	add: {
		marginInlineStart: 'auto',
		fontSize: typography.fontSize4,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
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
		fontVariantNumeric: 'tabular-nums',
	},
})

/** A compact stepper and a checkbox; the extras total follows both. */
export default function Bags() {
	const [bags, setBags] = createSignal<number | null>(1)
	const [priority, setPriority] = createSignal(false)
	const total = () => (bags() ?? 0) * 35 + (priority() ? 18 : 0)
	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.row)}>
				<span {...stylex.attrs(s.icon)}>
					<IconBox size={16} aria-hidden="true" />
				</span>
				<span {...stylex.attrs(s.text)}>
					Checked bags
					<span {...stylex.attrs(s.sub)}>23 kg each · $35</span>
				</span>
				<NumberInput
					value={bags()}
					onValueChange={setBags}
					min={0}
					max={3}
					size="compact"
				>
					<NumberInputGroup styles={s.stepper}>
						<NumberInputControl aria-label="Checked bags" />
						<NumberInputDecrement aria-label="Remove a bag" />
						<NumberInputIncrement aria-label="Add a bag" />
					</NumberInputGroup>
				</NumberInput>
			</div>
			<div {...stylex.attrs(s.row)}>
				<Checkbox
					label="Priority boarding"
					checked={priority()}
					onCheckedChange={(next) => setPriority(next === true)}
					styles={s.check}
				/>
				<span {...stylex.attrs(s.add)}>+$18</span>
			</div>
			<p {...stylex.attrs(s.total)}>
				<span>Extras</span>
				<strong {...stylex.attrs(s.sum)}>${total()}</strong>
			</p>
		</div>
	)
}
