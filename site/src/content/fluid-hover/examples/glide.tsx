import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import {
	fluidHoverHighlight,
	fluidHoverItem,
	fluidHoverList,
} from '@celados/glaze/stylex/fluid-hover'
import { text } from '@celados/glaze/stylex/text'
import {
	colors,
	font,
	motion as tier,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	pair: {
		display: 'grid',
		gridTemplateColumns: {
			default: '1fr',
			'@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
		},
		gap: 20,
		width: '100%',
		maxWidth: 576,
	},
	specimen: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		minWidth: 0,
	},
	frame: {
		boxSizing: 'border-box',
		width: '100%',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	list: { display: 'flex', flexDirection: 'column', gap: 4, padding: 8 },
	row: {
		display: 'flex',
		alignItems: 'center',
		width: '100%',
		height: size.control,
		paddingInline: 12,
		borderStyle: 'none',
		borderRadius: shape.item,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		textAlign: 'start',
		cursor: 'pointer',
	},
	// Each row lights itself: the fill blinks off in every gap.
	plainRow: {
		backgroundColor: {
			default: 'transparent',
			[canHover]: { default: 'transparent', ':hover': colors.hover },
		},
		transitionProperty: 'background-color',
		transitionDuration: tier.colorFade,
	},
	caption: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		textAlign: 'center',
	},
	code: {
		paddingBlock: 1,
		paddingInline: 4,
		borderRadius: 4,
		fontFamily: font.mono,
		color: colors.foreground,
		backgroundColor: 'light-dark(#EBEBED, #2C2C2C)',
	},
})

const rows = ['Inbox', 'Drafts', 'Sent', 'Archive', 'Trash']

export default function FluidHoverGlide() {
	return (
		<div {...stylex.props(s.pair)}>
			<div {...stylex.props(s.specimen)}>
				<div {...stylex.props(s.frame)}>
					<div {...stylex.props(s.list)}>
						<For each={rows}>
							{(label) => (
								<button type="button" {...stylex.props(s.row, s.plainRow)}>
									{label}
								</button>
							)}
						</For>
					</div>
				</div>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">❌</span> Plain
					<code {...stylex.props(s.code)}>:hover</code> blinks at every gap
				</span>
			</div>
			<div {...stylex.props(s.specimen)}>
				<div {...stylex.props(s.frame)}>
					<div
						ref={motion((list) =>
							attachFluidHover(list, {
								nearest: true,
								highlight: fluidHoverHighlight(),
							}),
						)}
						{...fluidHoverList(s.list)}
					>
						<For each={rows}>
							{(label, index) => (
								<button type="button" {...fluidHoverItem(index(), s.row)}>
									{label}
								</button>
							)}
						</For>
					</div>
				</div>
				<span {...text({ role: 'caption', tone: 'muted' }, s.caption)}>
					<span aria-hidden="true">✅</span> Fluid hover glides, one pass, one
					target
				</span>
			</div>
		</div>
	)
}
