import { button } from '@celados/glaze/stylex/button'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { DigitSwap } from '~/patterns/effects/text-motion'

const s = stylex.create({
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 20,
		width: 320,
		maxWidth: '100%',
	},
	field: { display: 'flex', flexDirection: 'column', gap: 8 },
	label: { fontSize: 12, lineHeight: '16px', color: colors.mutedForeground },
	digits: {
		fontFamily: font.mono,
		fontSize: 18,
		lineHeight: '28px',
		letterSpacing: '0.08em',
		fontVariantNumeric: 'tabular-nums',
	},
	foreground: { color: colors.foreground },
	muted: { color: colors.mutedForeground },
	toggle: { alignSelf: 'flex-start' },
})

export default function DigitSwapExample() {
	const [revealed, setRevealed] = createSignal(false)
	return (
		<div {...stylex.props(s.card)}>
			<div {...stylex.props(s.field)}>
				<span {...stylex.props(s.label)}>Card number</span>
				<DigitSwap
					value={revealed() ? '4242 4242 4242 0806' : '•••• •••• •••• 0806'}
					animationKey={revealed() ? 'revealed' : 'masked'}
					direction={revealed() ? 'up' : 'down'}
					suffixLength={4}
					glyphStyles={revealed() ? s.foreground : s.muted}
					suffixStyles={s.foreground}
					class={stylex.props(s.digits).class}
				/>
			</div>
			<button
				type="button"
				aria-pressed={revealed() ? 'true' : 'false'}
				{...button({ variant: 'secondary' }, s.toggle)}
				onClick={() => setRevealed((v) => !v)}
			>
				{revealed() ? 'Hide number' : 'Show number'}
			</button>
		</div>
	)
}
