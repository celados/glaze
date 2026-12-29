import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { datePattern, formatDate, parseDate } from '@ui-sdk/core/date'
import { createSignal, createUniqueId, For, Show } from 'solid-js'

const PARSE_LOCALES = ['en-US', 'de-DE', 'fr-FR', 'ko-KR']

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 240,
	},
	locales: { width: '100%' },
	out: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minHeight: 38,
		margin: 0,
		lineHeight: 1.3,
	},
	iso: {
		fontFamily: font.mono,
		fontSize: 15,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
	read: { fontSize: typography.fontSize3, color: colors.mutedForeground },
})

/** The same digits read in each locale's own order. */
export default function ParseDate() {
	const [locale, setLocale] = createSignal('en-US')
	const [text, setText] = createSignal('03.04.2027')
	const out = createUniqueId()
	const iso = () => parseDate(text(), locale(), { referenceDate: '2026-11-02' })
	const pattern = () => datePattern(locale())
	return (
		<div {...stylex.attrs(s.root)}>
			<SegmentedControl
				aria-label="Locale"
				size="compact"
				value={locale()}
				onValueChange={(value) => value && setLocale(value)}
				styles={s.locales}
			>
				<For each={PARSE_LOCALES}>
					{(tag) => <SegmentedControlItem value={tag} label={tag} />}
				</For>
			</SegmentedControl>
			<Field>
				<FieldLabel>Return flight</FieldLabel>
				<FieldControl
					value={text()}
					placeholder={pattern().placeholder}
					spellcheck="false"
					aria-describedby={out}
					onInput={(event) => setText(event.currentTarget.value)}
				/>
			</Field>
			<p
				id={out}
				aria-live="polite"
				data-invalid={iso() ? undefined : ''}
				{...stylex.attrs(s.out)}
			>
				<Show
					when={iso()}
					fallback={
						<span {...stylex.attrs(s.read)}>
							Not a date in {pattern().placeholder}
						</span>
					}
				>
					{(date) => (
						<>
							<code {...stylex.attrs(s.iso)}>{date()}</code>
							<span {...stylex.attrs(s.read)}>
								{formatDate(date(), locale(), {
									weekday: 'short',
									day: 'numeric',
									month: 'short',
									year: 'numeric',
								})}
							</span>
						</>
					)}
				</Show>
			</p>
		</div>
	)
}
