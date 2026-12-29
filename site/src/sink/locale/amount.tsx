import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	formatNumber,
	formatNumberToParts,
	isPartialNumber,
	parseNumber,
} from '@ui-sdk/core/number'
import { createSignal, createUniqueId, Show } from 'solid-js'

import { LocaleSwitch, text } from './shared'

const amountLocales = ['en-US', 'de-DE', 'fr-FR', 'hi-IN'] as const
const currencyOf: Record<string, string> = {
	'en-US': 'USD',
	'de-DE': 'EUR',
	'fr-FR': 'EUR',
	'hi-IN': 'INR',
}

function separatorsOf(locale: string) {
	const parts = formatNumberToParts(1234567.5, locale)
	const shown = (type: string) => {
		const value = parts.find((part) => part.type === type)?.value ?? ''
		return value.trim() ? value : 'space'
	}
	return { group: shown('group'), decimal: shown('decimal') }
}

const nudge = stylex.keyframes({
	'30%': { translate: '3px 0' },
	'60%': { translate: '-2px 0' },
})

const s = stylex.create({
	amount: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 260,
	},
	box: {
		animationName: {
			default: null,
			':is([data-rejected] *)': nudge,
			'@media (prefers-reduced-motion: reduce)': null,
		},
		animationDuration: '260ms',
	},
	input: {
		fontSize: typography.fontSize7,
		fontVariantNumeric: 'tabular-nums',
	},
	seps: {
		display: 'flex',
		alignItems: 'center',
		gap: 5,
		minHeight: 20,
		margin: 0,
		fontSize: typography.fontSize3,
		color: {
			default: colors.mutedForeground,
			':is([data-rejected] *)': danger.text,
		},
	},
	kbd: {
		display: 'inline-grid',
		placeItems: 'center',
		minWidth: 20,
		height: 20,
		paddingInline: 5,
		marginInlineEnd: 6,
		borderWidth: '1px 1px 2px',
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.kbd,
		backgroundColor: colors.card,
		color: colors.cardForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
	},
	out: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 10,
		margin: 0,
		paddingTop: 10,
		borderTopWidth: 1,
		borderTopStyle: 'dashed',
		borderTopColor: colors.border,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	code: {
		fontFamily: font.mono,
		fontSize: typography.fontSize4,
		color: colors.cardForeground,
	},
})

/** Type 1.234,5 in German. */
export default function Amount() {
	const [locale, setLocale] = createSignal('de-DE')
	const [draft, setDraft] = createSignal('1.234,5')
	const [rejected, setRejected] = createSignal<string | null>(null)
	const value = () => parseNumber(draft(), locale())
	const seps = () => separatorsOf(locale())
	const currency = () => currencyOf[locale()]
	const out = createUniqueId()

	return (
		<div
			data-rejected={rejected() === null ? undefined : ''}
			{...stylex.attrs(s.amount)}
		>
			<LocaleSwitch
				locales={amountLocales}
				value={locale()}
				onChange={(next) => {
					const current = value()
					setLocale(next)
					setRejected(null)
					if (current !== null) {
						setDraft(formatNumber(current, next, { maximumFractionDigits: 2 }))
					}
				}}
			/>
			<Field name="amount">
				<FieldLabel>Transfer amount</FieldLabel>
				<div {...stylex.attrs(s.box)}>
					<FieldControl
						value={draft()}
						inputmode="decimal"
						spellcheck={false}
						autocomplete="off"
						aria-describedby={out}
						suffix={currency()}
						styles={s.input}
						onInput={(event) => {
							const next = event.currentTarget.value
							if (
								isPartialNumber(next, locale(), {}, { allowNegative: false })
							) {
								setDraft(next)
								setRejected(null)
							} else {
								event.currentTarget.value = draft()
								setRejected(next.slice(-1) || null)
							}
						}}
						onBlur={() => {
							const current = value()
							if (current !== null) {
								setDraft(
									formatNumber(current, locale(), { maximumFractionDigits: 2 }),
								)
							}
						}}
					/>
				</div>
			</Field>
			<p {...stylex.attrs(s.seps)}>
				<Show
					when={rejected()}
					fallback={
						<>
							Groups <kbd {...stylex.attrs(s.kbd)}>{seps().group}</kbd>
							Decimal <kbd {...stylex.attrs(s.kbd)}>{seps().decimal}</kbd>
						</>
					}
				>
					{(char) => (
						<span>
							“{char()}” has no place in a {locale()} number
						</span>
					)}
				</Show>
			</p>
			<p id={out} aria-live="polite" {...stylex.attrs(s.out)}>
				<code {...stylex.attrs(s.code)}>{value() ?? '—'}</code>
				<span {...stylex.attrs(text.plain)}>
					{value() === null
						? 'Keep typing'
						: formatNumber(value() as number, locale(), {
								style: 'currency',
								currency: currency(),
							})}
				</span>
			</p>
		</div>
	)
}
