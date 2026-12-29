import { text } from '@celados/glaze/stylex/text'
import {
	colors,
	font,
	motion,
	shape,
	size,
	spacing,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	demo: { display: 'grid', gap: spacing.space4, justifyItems: 'start' },
	row: { display: 'flex', gap: spacing.space1 },
	item: {
		height: size.control,
		paddingInline: size.px,
		borderStyle: 'none',
		borderRadius: shape.item,
		backgroundColor: {
			default: 'transparent',
			':is([aria-pressed=true])': colors.active,
		},
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.text,
		cursor: 'pointer',
	},
	// ❌ A weight swap: the label widens and every item after it moves.
	plain: {
		fontWeight: { default: 400, ':is([aria-pressed=true])': 600 },
	},
	// ✅ Both weights stacked in one grid cell: the hidden semibold copy holds
	// the width, and the visible label animates its weight on the fast tier.
	cell: { display: 'inline-grid' },
	layer: {
		gridArea: '1 / 1',
		fontVariationSettings: font.normal,
		transitionProperty: 'font-variation-settings',
		transitionDuration: motion.fastDuration,
	},
	on: { fontVariationSettings: font.semibold },
	reserve: { visibility: 'hidden', fontVariationSettings: font.semibold },
})

const views = ['Overview', 'Activity', 'Settings', 'Members']

function Row(props: { reserved: boolean }) {
	const [view, setView] = createSignal('Overview')
	return (
		<div {...stylex.attrs(s.row)}>
			<For each={views}>
				{(label) => (
					<button
						type="button"
						aria-pressed={view() === label ? 'true' : 'false'}
						onClick={() => setView(label)}
						{...stylex.attrs(s.item, !props.reserved && s.plain)}
					>
						{props.reserved ? (
							<span {...stylex.attrs(s.cell)}>
								<span aria-hidden="true" {...stylex.attrs(s.layer, s.reserve)}>
									{label}
								</span>
								<span {...stylex.attrs(s.layer, view() === label && s.on)}>
									{label}
								</span>
							</span>
						) : (
							label
						)}
					</button>
				)}
			</For>
		</div>
	)
}

export default function MotionWeight() {
	return (
		<div {...stylex.attrs(s.demo)}>
			<span {...text({ role: 'caption', tone: 'muted' })}>
				fontWeight 400 → 600
			</span>
			<Row reserved={false} />
			<span {...text({ role: 'caption', tone: 'muted' })}>
				font.normal → font.semibold, width reserved
			</span>
			<Row reserved />
		</div>
	)
}
