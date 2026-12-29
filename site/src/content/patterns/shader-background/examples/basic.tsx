import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	SHADER_BACKGROUND_VARIANTS,
	ShaderBackground,
	type ShaderBackgroundVariant,
} from '~/patterns/effects/shader-background'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
	},
	hero: {
		position: 'relative',
		height: 280,
		borderRadius: 16,
		overflow: 'hidden',
	},
	title: {
		position: 'absolute',
		insetInline: 0,
		bottom: 20,
		margin: 0,
		textAlign: 'center',
		color: 'white',
		fontSize: typography.fontSize7,
		fontWeight: 600,
		textShadow: '0 1px 12px rgb(0 0 0 / 0.35)',
	},
	select: { width: 240, maxWidth: '100%' },
	note: { fontSize: typography.fontSize2, color: colors.mutedForeground },
})

const variants = SHADER_BACKGROUND_VARIANTS.map((value) => ({
	value,
	label: value.replaceAll('-', ' '),
}))

export default function ShaderBackgroundBasic() {
	const [variant, setVariant] =
		createSignal<ShaderBackgroundVariant>('mesh-gradient')
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.hero)}>
				<ShaderBackground variant={variant()} width="100%" height="100%" />
				<p {...stylex.props(s.title)}>Shader backgrounds</p>
			</div>
			<div {...stylex.props(s.select)}>
				<Select
					items={variants}
					value={variant()}
					onValueChange={(value) => value && setVariant(value)}
				>
					<SelectTrigger aria-label="Shader" />
					<SelectContent />
				</Select>
			</div>
			<span {...stylex.props(s.note)}>
				Every shader runs with its preset; pass its parameters to tune it.
			</span>
		</div>
	)
}
