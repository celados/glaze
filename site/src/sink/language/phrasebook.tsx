import { IconChevronLeft, IconChevronRight } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { isRTL, pageLocale, toLocale } from '@ui-sdk/core'
import { formatNumber } from '@ui-sdk/core/number'
import { createEffect, createSignal } from 'solid-js'

const PHRASES = [
	{
		tag: 'ar_EG',
		name: 'العربية',
		text: 'أين المحطة؟',
		dir: 'rtl',
		currency: 'EGP',
		fare: 30,
	},
	{
		tag: 'pt_BR',
		name: 'Português',
		text: 'Onde fica a estação?',
		dir: 'ltr',
		currency: 'BRL',
		fare: 5.2,
	},
	{
		tag: 'he_IL',
		name: 'עברית',
		text: 'איפה התחנה?',
		dir: 'rtl',
		currency: 'ILS',
		fare: 8.5,
	},
	{
		tag: 'ja_JP',
		name: '日本語',
		text: '駅はどこですか？',
		dir: 'ltr',
		currency: 'JPY',
		fare: 210,
	},
	{
		tag: 'en_GB',
		name: 'English',
		text: 'Where is the station?',
		dir: 'ltr',
		currency: 'GBP',
		fare: 2.8,
	},
] as const

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 250,
	},
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		minHeight: 116,
		boxSizing: 'border-box',
		paddingBlock: 14,
		paddingInline: 16,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	lang: {
		margin: 0,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	text: { margin: 0, fontSize: 26, lineHeight: 1.15 },
	// Sans, not mono: the mono face has no Arabic, Devanagari or CJK, and its
	// fallback mangles the separators of a localized amount.
	fare: {
		marginTop: 'auto',
		marginBottom: 0,
		fontVariantNumeric: 'tabular-nums',
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	nav: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	tag: {
		display: 'flex',
		alignItems: 'center',
		gap: 5,
		margin: 0,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	code: { fontFamily: font.mono, color: colors.cardForeground },
	dir: {
		paddingBlock: 1,
		paddingInline: 5,
		borderRadius: shape.mark,
		backgroundColor: colors.tint,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
	flip: { transform: { default: null, ':dir(rtl)': 'scaleX(-1)' } },
})

/** Arrows follow the card's language: in Arabic and Hebrew, ← goes forward. */
export default function Phrasebook() {
	const [index, setIndex] = createSignal(0)
	let fare: HTMLSpanElement | undefined
	const phrase = () => PHRASES[index()]
	const locale = () => toLocale(phrase().tag)
	const go = (by: number) =>
		setIndex((current) => (current + by + PHRASES.length) % PHRASES.length)

	// pageLocale reads the nearest lang attribute, so the fare follows the card's language.
	createEffect(
		() => phrase(),
		(current) => {
			if (!fare) return
			fare.textContent = formatNumber(current.fare, pageLocale(fare), {
				style: 'currency',
				currency: current.currency,
			})
		},
	)

	function onKeyDown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
		event.preventDefault()
		const forward = isRTL(event.currentTarget) ? 'ArrowLeft' : 'ArrowRight'
		go(event.key === forward ? 1 : -1)
	}

	return (
		<div {...stylex.attrs(s.root)}>
			<div
				lang={locale()}
				dir={phrase().dir}
				tabindex="0"
				role="group"
				aria-roledescription="phrase"
				aria-label={`Phrase ${index() + 1} of ${PHRASES.length}`}
				onKeyDown={onKeyDown}
				{...stylex.attrs(s.card)}
			>
				<p {...stylex.attrs(s.lang)}>{phrase().name}</p>
				<p {...stylex.attrs(s.text)}>{phrase().text}</p>
				<p {...stylex.attrs(s.fare)}>
					<span ref={fare} />
				</p>
			</div>
			<div {...stylex.attrs(s.nav)}>
				<button
					type="button"
					aria-label="Previous phrase"
					onClick={() => go(-1)}
					{...button({
						variant: 'secondary',
						size: 'compact',
						iconOnly: true,
						shape: 'pill',
					})}
				>
					<IconChevronLeft aria-hidden="true" {...buttonStyle().icon(s.flip)} />
				</button>
				<p {...stylex.attrs(s.tag)}>
					<code {...stylex.attrs(s.code)}>{phrase().tag}</code>{' '}
					<span aria-hidden="true">→</span>{' '}
					<code {...stylex.attrs(s.code)}>{locale()}</code>
					<span {...stylex.attrs(s.dir)}>
						{phrase().dir === 'rtl' ? 'RTL' : 'LTR'}
					</span>
				</p>
				<button
					type="button"
					aria-label="Next phrase"
					onClick={() => go(1)}
					{...button({
						variant: 'secondary',
						size: 'compact',
						iconOnly: true,
						shape: 'pill',
					})}
				>
					<IconChevronRight
						aria-hidden="true"
						{...buttonStyle().icon(s.flip)}
					/>
				</button>
			</div>
		</div>
	)
}
