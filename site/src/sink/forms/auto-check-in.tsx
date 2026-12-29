import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import { IconCheck, IconX } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Switch, SwitchThumb } from '@ui-sdk/solid/switch'
import { createSignal, Show } from 'solid-js'

// The tile is one big toggle, a designed block
// (docs/sink-porting.md#components): upstream's chunky switch on UI
// SDK's Switch parts, inked with the tile's region.
const s = stylex.create({
	root: { width: '100%', maxWidth: 262, gap: 4 },
	title: {
		fontSize: typography.fontSize7,
		lineHeight: 1.2,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
		cursor: 'pointer',
	},
	description: { minHeight: '2.6em' },
	switch: {
		display: 'block',
		width: 84,
		height: 46,
		marginTop: 12,
		padding: 4,
		borderWidth: 0,
		borderRadius: 14,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.foreground} 28%, transparent)`,
			':is([data-checked])': colors.foreground,
		},
		cursor: 'pointer',
		transitionProperty: 'background-color',
		transitionDuration: motion.fastDuration,
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
		},
		outlineOffset: 3,
	},
	thumb: {
		display: 'grid',
		placeItems: 'center',
		width: 38,
		height: 38,
		borderRadius: 11,
		backgroundColor: colors.background,
		color: colors.foreground,
		boxShadow: '0 2px 6px oklch(0 0 0 / 0.18)',
		translate: { default: '0 0', ':is([data-checked])': '38px 0' },
		transitionProperty: 'translate',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
})

/** A switch under its own heading: the tap, the label and Space all flip it. */
export default function AutoCheckIn() {
	const [on, setOn] = createSignal(true)
	return (
		<Field styles={s.root}>
			<FieldLabel styles={s.title}>Automatic check-in</FieldLabel>
			<FieldDescription styles={s.description}>
				{on()
					? 'Boarding pass lands 24 h before takeoff.'
					: 'You’ll check in yourself at the desk.'}
			</FieldDescription>
			<Switch
				checked={on()}
				onCheckedChange={(checked) => {
					setOn(checked)
				}}
				{...stylex.attrs(s.switch)}
			>
				<SwitchThumb {...stylex.attrs(s.thumb)}>
					<Show when={on()} fallback={<IconX size={16} aria-hidden="true" />}>
						<IconCheck size={16} aria-hidden="true" />
					</Show>
				</SwitchThumb>
			</Switch>
		</Field>
	)
}
