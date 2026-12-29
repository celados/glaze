// Helpers shared by the locale tiles, ported from vercel-labs/ui
// apps/docs/app/sink/tiles/locale.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0).
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	switch: { alignSelf: 'center' },
})

/** A row of locale tags; one is on. */
export function LocaleSwitch(props: {
	locales: readonly string[]
	value: string
	onChange: (locale: string) => void
}) {
	return (
		<SegmentedControl
			aria-label="Locale"
			size="compact"
			value={props.value}
			onValueChange={(next) => next && props.onChange(next)}
			styles={s.switch}
		>
			<For each={props.locales}>
				{(tag) => <SegmentedControlItem value={tag} label={tag} />}
			</For>
		</SegmentedControl>
	)
}

/** Shared type roles of the locale tiles. */
export const text = stylex.create({
	label: {
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	sub: {
		margin: 0,
		fontSize: typography.fontSize2,
		lineHeight: 1.4,
		color: colors.mutedForeground,
	},
	mono: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	plain: { margin: 0 },
})
