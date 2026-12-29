import { IconMaximize2 } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { ArtboardParts, HANDLES } from './frame-plan'

const s = stylex.create({
	fill: {
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		display: 'grid',
		minWidth: 0,
		minHeight: 0,
		marginTop: -10,
		marginInline: -10,
	},
	surface: {
		position: 'relative',
		borderRadius: 14,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	frame: {
		position: 'absolute',
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'space-between',
		paddingBlock: 10,
		paddingInline: 12,
		boxSizing: 'border-box',
		borderWidth: 1.5,
		borderStyle: 'solid',
		borderColor: brand.accent,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 10%, transparent)`,
		cursor: 'move',
		touchAction: 'none',
		userSelect: 'none',
	},
	name: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		overflow: 'hidden',
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	size: {
		alignSelf: 'center',
		paddingBlock: 2,
		paddingInline: 6,
		borderRadius: 5,
		backgroundColor: brand.accent,
		color: brand.accentForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
	},
	handle: {
		position: 'absolute',
		width: 12,
		height: 12,
		padding: 0,
		boxSizing: 'border-box',
		borderWidth: 1.5,
		borderStyle: 'solid',
		borderColor: brand.accent,
		borderRadius: 3,
		backgroundColor: colors.card,
		transform: 'translate(-50%, -50%)',
		scale: {
			default: null,
			':is([data-dragging] *)': 1.2,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': 1.2,
			},
		},
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: colors.cardForeground,
		outlineOffset: 2,
		transitionProperty: 'scale',
		transitionDuration: motion.moderateDuration,
	},
	nw: { left: 0, top: 0 },
	n: { left: '50%', top: 0 },
	ne: { left: '100%', top: 0 },
	e: { left: '100%', top: '50%' },
	se: { left: '100%', top: '100%' },
	s: { left: '50%', top: '100%' },
	sw: { left: 0, top: '100%' },
	w: { left: 0, top: '50%' },
})

/** Drag the frame or one of its eight handles; a focused handle resizes with the arrow keys. */
export default function Artboard() {
	return (
		<div {...stylex.props(s.fill)}>
			<ArtboardParts.Root {...stylex.props(s.surface)}>
				{(state) => (
					<ArtboardParts.Box {...stylex.props(s.frame)}>
						<span {...stylex.props(s.name)}>
							<IconMaximize2 size={14} aria-hidden="true" />
							Hero banner
						</span>
						<span {...stylex.props(s.size)}>
							{state.width} × {state.height}
						</span>
						<For each={Object.keys(HANDLES) as (keyof typeof HANDLES)[]}>
							{(handle) => (
								<ArtboardParts.Handle
									value={handle}
									data-at={handle}
									{...stylex.props(s.handle, s[handle])}
								/>
							)}
						</For>
					</ArtboardParts.Box>
				)}
			</ArtboardParts.Root>
		</div>
	)
}
