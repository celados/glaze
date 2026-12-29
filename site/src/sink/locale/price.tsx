import {
	colors,
	font,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	formatNumber,
	formatNumberRange,
	formatNumberToParts,
} from '@ui-sdk/core/number'
import { createSignal, For } from 'solid-js'

import { LocaleSwitch } from './shared'

const prices = [
	{ locale: 'en-US', currency: 'USD', night: 1249.99, low: 120, high: 340 },
	{ locale: 'de-DE', currency: 'EUR', night: 1149.5, low: 110, high: 315 },
	{ locale: 'ja-JP', currency: 'JPY', night: 186400, low: 17900, high: 50800 },
	{ locale: 'hi-IN', currency: 'INR', night: 104250, low: 9990, high: 28400 },
]

const s = stylex.create({
	price: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 14,
		width: '100%',
	},
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		width: '100%',
		maxWidth: 250,
		paddingBlock: 16,
		paddingInline: 18,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
	},
	room: {
		margin: 0,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	amount: {
		display: 'flex',
		alignItems: 'flex-start',
		flexWrap: 'wrap',
		margin: 0,
		fontSize: 38,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		letterSpacing: '-0.03em',
		fontVariantNumeric: 'tabular-nums',
		color: colors.cardForeground,
	},
	part: {
		marginTop: {
			default: null,
			':is([data-small])': 4,
		},
		marginInline: {
			default: null,
			':is([data-part="currency"])': '1px 2px',
		},
		fontSize: {
			default: null,
			':is([data-small], [data-part="literal"])': 17,
		},
		letterSpacing: {
			default: null,
			':is([data-small])': 0,
		},
		whiteSpace: {
			default: null,
			':is([data-part="literal"])': 'pre',
		},
		color: {
			default: null,
			':is([data-small])': colors.mutedForeground,
		},
	},
	per: {
		alignSelf: 'flex-end',
		marginInlineStart: 6,
		marginBottom: 4,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.normal,
		letterSpacing: 0,
		color: colors.mutedForeground,
	},
	range: {
		margin: 0,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	strong: {
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
		color: colors.cardForeground,
	},
})

/** Big dollars, small cents. */
export default function Price() {
	const [locale, setLocale] = createSignal('en-US')
	const price = () =>
		prices.find((entry) => entry.locale === locale()) ?? prices[0]
	const format = () =>
		({ style: 'currency', currency: price().currency }) as const
	/** Each part, marked small after the decimal and for the currency sign. */
	const parts = () => {
		let afterDecimal = false
		return formatNumberToParts(price().night, locale(), format()).map(
			(part) => {
				afterDecimal ||= part.type === 'decimal'
				return { ...part, small: afterDecimal || part.type === 'currency' }
			},
		)
	}
	return (
		<div {...stylex.attrs(s.price)}>
			<LocaleSwitch
				locales={prices.map((entry) => entry.locale)}
				value={locale()}
				onChange={setLocale}
			/>
			<div {...stylex.attrs(s.card)}>
				<p {...stylex.attrs(s.room)}>Ocean suite</p>
				<p
					aria-label={formatNumber(price().night, locale(), format())}
					{...stylex.attrs(s.amount)}
				>
					<For each={parts()}>
						{(part) => (
							<span
								aria-hidden="true"
								data-part={part.type}
								data-small={part.small ? '' : undefined}
								{...stylex.attrs(s.part)}
							>
								{part.value}
							</span>
						)}
					</For>
					<span {...stylex.attrs(s.per)}>/ night</span>
				</p>
				<p {...stylex.attrs(s.range)}>
					Other rooms{' '}
					<strong {...stylex.attrs(s.strong)}>
						{formatNumberRange(price().low, price().high, locale(), {
							...format(),
							maximumFractionDigits: 0,
						})}
					</strong>
				</p>
			</div>
		</div>
	)
}
