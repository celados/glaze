import { IconHeart, IconStar } from '@celados/glaze/icons'
import { Toggle } from '@celados/glaze/toggle'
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
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 18,
		width: '100%',
		maxWidth: 250,
		padding: 16,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	top: {
		display: 'flex',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 8,
	},
	name: {
		margin: 0,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	place: {
		display: 'flex',
		alignItems: 'center',
		gap: 4,
		margin: '4px 0 0',
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	star: { color: brand.accent },
	foot: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
	},
	price: {
		margin: 0,
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
	},
	per: {
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
	},
	status: {
		margin: 0,
		fontSize: typography.fontSize3,
		color: brand.accent,
		textAlign: 'end',
	},
})

/** A lone toggle: pressed stays pressed. */
export default function SaveHotel() {
	const [saved, setSaved] = createSignal(false)
	return (
		<article {...stylex.attrs(s.card)}>
			<div {...stylex.attrs(s.top)}>
				<div>
					<p {...stylex.attrs(s.name)}>Casa Albergaria Dona Sofia</p>
					<p {...stylex.attrs(s.place)}>
						Porto, Ribeira ·{' '}
						<IconStar size={12} aria-hidden="true" {...stylex.attrs(s.star)} />{' '}
						4.8
					</p>
				</div>
				<Toggle
					aria-label="Save hotel"
					icon={IconHeart}
					pressed={saved()}
					onPressedChange={setSaved}
				/>
			</div>
			<div {...stylex.attrs(s.foot)}>
				<p {...stylex.attrs(s.price)}>
					€186<span {...stylex.attrs(s.per)}> / night</span>
				</p>
				<p {...stylex.attrs(s.status)} role="status">
					{saved() ? 'Saved to Summer in Portugal' : ''}
				</p>
			</div>
		</article>
	)
}
