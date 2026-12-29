import { IconArrowUpRight, IconSparkles } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

import { MetallicButton } from '~/patterns/effects/metallic-button'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
	icon: { width: 16, height: 16, flexShrink: 0 },
	small: { width: 14, height: 14 },
})

export default function MetallicButtonBasic() {
	return (
		<div {...stylex.attrs(s.row)}>
			<MetallicButton>
				Continue
				<IconArrowUpRight aria-hidden="true" {...stylex.attrs(s.icon)} />
			</MetallicButton>
			<MetallicButton size="sm">
				<IconSparkles aria-hidden="true" {...stylex.attrs(s.small)} />
				Generate
			</MetallicButton>
			<MetallicButton size="icon" aria-label="Magic tools">
				<IconSparkles aria-hidden="true" {...stylex.attrs(s.icon)} />
			</MetallicButton>
		</div>
	)
}
