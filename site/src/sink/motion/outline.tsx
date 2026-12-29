import {
	IconFolder,
	IconGripVertical,
	IconRectangleHorizontal,
} from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { OUTLINE, OutlineParts } from './outline-plan'
import { createFlip } from './shared'

const preview = ':is([data-drag-preview])'
const parent = ':is([data-parent] *)'

const s = stylex.create({
	outline: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		width: '100%',
		maxWidth: 240,
		padding: 6,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow4,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		height: 30,
		paddingInlineEnd: 10,
		// The depth comes from the primitive (`--depth`).
		paddingInlineStart: 'calc(4px + var(--depth, 0) * 18px)',
		borderRadius: shape.item,
		fontSize: typography.fontSize4,
		fontVariationSettings: {
			default: null,
			':is([data-parent])': font.semibold,
		},
		backgroundColor: {
			default: null,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': colors.hover,
			},
			':is([data-moving]:not([data-drag-preview]))': `color-mix(in oklab, ${brand.accent} 12%, transparent)`,
			[preview]: colors.card,
		},
		boxShadow: {
			default: null,
			':is([data-moving]:not([data-drag-preview]))': `inset 0 0 0 1px color-mix(in oklab, ${brand.accent} 50%, transparent)`,
			[preview]: `0 12px 24px -10px ${colors.scrim}`,
		},
		cursor: { default: 'grab', [preview]: 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
		transitionProperty: 'padding, background-color',
		transitionDuration: motion.moderateDuration,
	},
	grip: { flex: 'none', color: colors.mutedForeground },
	icon: {
		flex: 'none',
		color: { default: colors.mutedForeground, [parent]: brand.accent },
	},
})

/** Drag a row up or down, and sideways to change its depth; Space picks it up for the arrows. */
export default function Outline() {
	let root: HTMLElement | undefined
	return (
		<OutlineParts.Root ref={(el) => (root = el)} {...stylex.props(s.outline)}>
			{(state) => {
				createFlip(
					() => root,
					() => state.rows.map((row) => `${row.key}:${row.depth}`).join(),
				)
				const isParent = (index: number) =>
					(state.rows[index + 1]?.depth ?? -1) > state.rows[index]!.depth
				return (
					<For each={state.rows} keyed={(row) => row.key}>
						{(row, index) => (
							<OutlineParts.Row value={row().key} {...stylex.props(s.row)}>
								<IconGripVertical
									size={14}
									aria-hidden="true"
									{...stylex.props(s.grip)}
								/>
								<Show
									when={isParent(index())}
									fallback={
										<IconRectangleHorizontal
											size={14}
											aria-hidden="true"
											{...stylex.props(s.icon)}
										/>
									}
								>
									<IconFolder
										size={14}
										aria-hidden="true"
										{...stylex.props(s.icon)}
									/>
								</Show>
								<span>{OUTLINE[row().key]}</span>
							</OutlineParts.Row>
						)}
					</For>
				)
			}}
		</OutlineParts.Root>
	)
}
