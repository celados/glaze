import { ColorPicker } from '@celados/glaze/color-picker'
import {
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { formatColor, mixColor, parseColor } from '@ui-sdk/core/color'
import { createSignal } from 'solid-js'

import { black, readableInk, white } from './shared'

const brandPresets = [
	'#e5484d',
	'#f76b15',
	'#ffc53d',
	'#30a46c',
	'#12a594',
	'#0090ff',
	'#6e56cf',
	'#d6409f',
]

const s = stylex.create({
	root: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 20,
		width: '100%',
		maxWidth: 580,
	},
	picker: { flex: '0 1 260px', minWidth: 0 },
	site: {
		display: 'flex',
		flex: '1 1 220px',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 12,
		minWidth: 0,
		paddingBlock: '14px 18px',
		paddingInline: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.panel,
		backgroundColor: colors.background,
	},
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		width: '100%',
		paddingBottom: 12,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		fontSize: typography.fontSize3,
	},
	logo: { width: 18, height: 18, borderRadius: shape.small },
	name: { fontVariationSettings: font.semibold },
	link: { marginInlineStart: 'auto', color: colors.mutedForeground },
	badge: {
		paddingBlock: 3,
		paddingInline: 9,
		borderRadius: shape.round,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
	},
	head: {
		margin: 0,
		fontSize: typography.fontSize7,
		lineHeight: 1.15,
		letterSpacing: '-0.01em',
		textWrap: 'balance',
	},
	actions: { display: 'flex', flexWrap: 'wrap', gap: 8 },
	action: {
		display: 'inline-flex',
		alignItems: 'center',
		height: 32,
		paddingInline: 14,
		borderRadius: shape.button,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	more: {
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		color: colors.cardForeground,
	},
	fade: {
		transitionProperty: 'background-color, color',
		transitionDuration: motion.moderateDuration,
	},
	fill: (background: string, ink: string) => ({
		backgroundColor: background,
		color: ink,
	}),
})

/** The site preview takes the picked color: a solid fill, its readable ink and a tint. */
export default function BrandColor() {
	const [value, setValue] = createSignal('#6e56cf')
	const brand = () => parseColor(value()) ?? black
	const ink = () => formatColor(readableInk(brand()), 'hex')
	const tint = () => formatColor(mixColor(brand(), white, 0.86), 'hex')
	const tintInk = () => formatColor(mixColor(brand(), black, 0.3), 'hex')
	return (
		<div {...stylex.props(s.root)}>
			<ColorPicker
				aria-label="Brand color"
				alpha={false}
				formats={['hex']}
				defaultFormat="hex"
				swatches={brandPresets}
				value={value()}
				onValueChange={setValue}
				styles={s.picker}
			/>
			<div {...stylex.props(s.site)} aria-hidden="true">
				<div {...stylex.props(s.bar)}>
					<span {...stylex.props(s.logo, s.fade, s.fill(value(), ink()))} />
					<span {...stylex.props(s.name)}>Fieldnote</span>
					<span {...stylex.props(s.link)}>Pricing</span>
				</div>
				<span {...stylex.props(s.badge, s.fade, s.fill(tint(), tintInk()))}>
					New · Shared notebooks
				</span>
				<p {...stylex.props(s.head)}>Notes your whole team can find.</p>
				<div {...stylex.props(s.actions)}>
					<span {...stylex.props(s.action, s.fade, s.fill(value(), ink()))}>
						Start free
					</span>
					<span {...stylex.props(s.action, s.more)}>Book a demo</span>
				</div>
			</div>
		</div>
	)
}
