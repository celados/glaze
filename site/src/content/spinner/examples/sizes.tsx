import { Spinner } from '@celados/glaze/spinner'
import { brand, colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	muted: { color: colors.mutedForeground },
	brand: { color: brand.accent },
})

export default function SpinnerSizes() {
	return (
		<>
			<Spinner size={12} />
			<Spinner size={16} />
			<Spinner size={24} strokeWidth={1.25} />
			<Spinner size={32} strokeWidth={1} styles={s.muted} />
			<Spinner size={32} strokeWidth={1} styles={s.brand} />
		</>
	)
}
