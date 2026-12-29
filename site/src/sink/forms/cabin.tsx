import { IconSparkles, IconStar, IconUser } from '@celados/glaze/icons'
import { radioStyle } from '@celados/glaze/stylex/radio'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/solid/radio'
import { For } from 'solid-js'

const cabins: {
	value: string
	label: string
	price: string
	icon: typeof IconUser
}[] = [
	{ value: 'economy', label: 'Economy', price: '$412', icon: IconUser },
	{ value: 'premium', label: 'Premium', price: '$689', icon: IconStar },
	{ value: 'business', label: 'Business', price: '$1,940', icon: IconSparkles },
]

const canHover = '@media (hover: hover) and (pointer: fine)'
const checked = ':has([data-checked])'

const s = stylex.create({
	group: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, 1fr)',
		gap: 8,
		width: '100%',
		maxWidth: 280,
	},
	card: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		padding: 12,
		borderRadius: shape.container,
		backgroundColor: {
			default: colors.card,
			':hover': { default: null, [canHover]: colors.muted },
			[checked]: `color-mix(in oklab, ${brand.accent} 10%, ${colors.card})`,
		},
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			[checked]: `inset 0 0 0 1.5px ${brand.accent}`,
			':has(:focus-visible)': `inset 0 0 0 1.5px ${brand.accent}, 0 0 0 3px ${brand.focusRing}`,
		},
		cursor: 'pointer',
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	top: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 22,
		color: {
			default: colors.mutedForeground,
			[`:is(${checked})`]: brand.accent,
		},
	},
	name: {
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	price: {
		marginTop: 2,
		fontSize: typography.fontSize7,
		lineHeight: 1.1,
		whiteSpace: 'nowrap',
	},
	radio: { outline: 'none' },
})

/** Whole cards are the radios' labels; the group's arrows move between them. */
export default function Cabin() {
	const r = radioStyle()
	return (
		<RadioGroup
			defaultValue="premium"
			aria-label="Cabin"
			{...stylex.attrs(s.group)}
		>
			<For each={cabins}>
				{(cabin) => {
					const Icon = dynamic(() => cabin.icon)
					return (
						<label {...stylex.attrs(s.card)}>
							<span {...stylex.attrs(s.top)}>
								<Icon size={16} aria-hidden="true" />
								<Radio value={cabin.value} {...r.radio(s.radio)}>
									<RadioIndicator {...r.indicator()} />
								</Radio>
							</span>
							<span {...stylex.attrs(s.name)}>{cabin.label}</span>
							<span {...stylex.attrs(s.price)}>{cabin.price}</span>
						</label>
					)
				}}
			</For>
		</RadioGroup>
	)
}
