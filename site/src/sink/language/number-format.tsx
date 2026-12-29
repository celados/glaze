import {
	colors,
	font,
	layer,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { formatNumber } from '@ui-sdk/core/number'
import { For } from 'solid-js'

import { FORMATS, FormatGroup, FormatOption, FormatRoot } from './format-plan'

const canHover = '@media (hover: hover) and (pointer: fine)'
const checked = ':is([data-checked])'

const s = stylex.create({
	root: {
		containerType: 'inline-size',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		width: '100%',
		textAlign: 'center',
	},
	amount: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: 'clamp(22px, 12cqi, 36px)',
		lineHeight: 1.1,
		letterSpacing: '-0.01em',
		fontVariantNumeric: 'tabular-nums',
		whiteSpace: 'nowrap',
	},
	rule: {
		marginBlock: '6px 16px',
		marginInline: 0,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	group: {
		display: 'flex',
		gap: 3,
		padding: 4,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	option: {
		width: 40,
		height: 32,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: { default: 'transparent', [checked]: layer.indicator },
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.cardForeground },
			[checked]: colors.cardForeground,
		},
		boxShadow: { default: null, [checked]: shadows.indicator },
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		letterSpacing: '0.04em',
		cursor: 'pointer',
		transitionProperty: 'background-color, color',
		transitionDuration: motion.moderateDuration,
	},
})

/** One tab stop for the group: arrows move and pick, Tab leaves. */
export default function NumberFormats() {
	return (
		<FormatRoot {...stylex.props(s.root)}>
			{(state) => {
				const current = () =>
					FORMATS.find((item) => item.value === state.format) ?? FORMATS[0]
				return (
					<>
						<p {...stylex.props(s.amount)}>
							{formatNumber(1234567.89, current().value, {
								style: 'currency',
								currency: current().currency,
							})}
						</p>
						<p {...stylex.props(s.rule)}>{current().rule}</p>
						<FormatGroup aria-label="Number format" {...stylex.props(s.group)}>
							<For each={FORMATS}>
								{(item) => (
									<FormatOption
										value={item.value}
										aria-label={item.name}
										{...stylex.props(s.option)}
									>
										{item.label}
									</FormatOption>
								)}
							</For>
						</FormatGroup>
					</>
				)
			}}
		</FormatRoot>
	)
}
