import { IconGripVertical } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { LayerParts, POSTER } from './layers-plan'
import { createFlip } from './shared'

const s = stylex.create({
	wrap: { width: '100%', maxWidth: 250 },
	list: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		margin: 0,
		padding: 4,
		listStyle: 'none',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
	},
	layer: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 38,
		paddingInline: '8px 12px',
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: {
			default: `0 0 0 1px ${colors.border}`,
			':is([data-moving])': `0 0 0 1px ${colors.border}, 0 12px 24px -10px ${colors.scrim}`,
		},
		fontVariationSettings: font.semibold,
		cursor: { default: 'grab', ':is([data-grabbed])': 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 1,
		position: { default: null, ':is([data-moving])': 'relative' },
		zIndex: { default: null, ':is([data-moving])': 1 },
		scale: { default: null, ':is([data-moving])': 1.02 },
		transform: {
			default: null,
			':is([data-grabbed])': 'translate(var(--drag-x, 0), var(--drag-y, 0))',
		},
		transitionProperty: {
			default: 'transform, box-shadow, scale',
			':is([data-grabbed])': 'box-shadow, scale',
		},
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	grip: { flex: 'none', color: colors.mutedForeground },
	icon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 24,
		height: 24,
		borderRadius: shape.small,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 14%, transparent)`,
		color: brand.accent,
	},
	name: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
})

/** Drag a row, or focus it and pick it up with Space; arrows move it, the others make room. */
export default function SortableLayers() {
	let root: HTMLElement | undefined
	return (
		<div {...stylex.props(s.wrap)}>
			<LayerParts.Root ref={(el) => (root = el)} {...stylex.props(s.list)}>
				{(state) => {
					createFlip(
						() => root,
						() => state.order.join(),
					)
					return (
						<For each={state.order}>
							{(key) => {
								const Icon = dynamic(() => POSTER[key]!.icon)
								return (
									<LayerParts.Item value={key} {...stylex.props(s.layer)}>
										<IconGripVertical
											size={16}
											aria-hidden="true"
											{...stylex.props(s.grip)}
										/>
										<span {...stylex.props(s.icon)}>
											<Icon size={16} aria-hidden="true" />
										</span>
										<span {...stylex.props(s.name)}>{POSTER[key]!.name}</span>
									</LayerParts.Item>
								)
							}}
						</For>
					)
				}}
			</LayerParts.Root>
		</div>
	)
}
