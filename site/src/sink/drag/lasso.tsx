import { IconCheck, IconLock } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { LOCKED, PHOTOS, PhotoParts } from './photos-plan'

const canHover = '@media (hover: hover) and (pointer: fine)'

// The photos are pictures: their gradients are the image, not the interface.
const art = stylex.create({
	dunes: {
		backgroundImage:
			'radial-gradient(circle at 74% 30%, oklch(0.97 0.06 95) 0 7px, transparent 8px), linear-gradient(180deg, transparent 0 55%, oklch(0.74 0.12 58) 55%), linear-gradient(170deg, oklch(0.9 0.07 80), oklch(0.82 0.1 66))',
	},
	fjord: {
		backgroundImage:
			'linear-gradient(200deg, transparent 0 48%, oklch(0.35 0.06 220) 48% 66%, transparent 66%), linear-gradient(180deg, oklch(0.78 0.06 230), oklch(0.5 0.08 235) 70%, oklch(0.36 0.06 205))',
	},
	lagoon: {
		backgroundImage:
			'radial-gradient(120% 70% at 50% 110%, oklch(0.68 0.12 195) 0 50%, transparent 51%), linear-gradient(170deg, oklch(0.92 0.06 180), oklch(0.78 0.1 190))',
	},
	glacier: {
		backgroundImage:
			'linear-gradient(160deg, transparent 0 52%, oklch(0.86 0.05 225) 52% 70%, transparent 70%), linear-gradient(180deg, oklch(0.98 0.012 220), oklch(0.82 0.05 228))',
	},
	mesa: {
		backgroundImage:
			'linear-gradient(180deg, oklch(0.86 0.07 70) 0 44%, oklch(0.62 0.13 40) 44% 72%, oklch(0.5 0.12 35) 72%)',
	},
	aurora: {
		backgroundImage:
			'radial-gradient(90% 50% at 30% 40%, oklch(0.7 0.15 158 / 0.85), transparent 70%), linear-gradient(180deg, oklch(0.27 0.05 250), oklch(0.34 0.06 220) 70%, oklch(0.22 0.03 250))',
	},
})
type Art = keyof typeof art
const light = new Set(['Glacier', 'Lagoon'])

const s = stylex.create({
	photos: {
		position: 'relative',
		display: 'grid',
		gridTemplateColumns: 'repeat(3, 1fr)',
		gap: 8,
		width: '100%',
		maxWidth: 280,
		padding: 10,
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		cursor: 'crosshair',
		userSelect: 'none',
	},
	head: {
		gridColumn: '1 / -1',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		height: 24,
		margin: 0,
		paddingInline: 2,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		pointerEvents: 'none',
	},
	clear: {
		height: 24,
		paddingInline: 10,
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.card,
			':hover': { default: null, [canHover]: colors.background },
		},
		boxShadow: `0 0 0 1px ${colors.border}`,
		color: colors.cardForeground,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		opacity: { default: 0, ':is([data-shown])': 1 },
		visibility: { default: 'hidden', ':is([data-shown])': 'visible' },
		pointerEvents: 'auto',
		outline: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'opacity',
		transitionDuration: motion.fastDuration,
	},
	photo: {
		position: 'relative',
		aspectRatio: '4 / 3',
		borderRadius: shape.item,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			':is([data-lassoed])': `0 0 0 2px ${colors.muted}, 0 0 0 4px color-mix(in oklab, ${brand.accent} 50%, transparent)`,
			':is([data-selected])': `0 0 0 2px ${colors.muted}, 0 0 0 4px ${brand.accent}`,
		},
		scale: { default: 1, ':is([data-selected])': 0.94 },
		filter: { default: null, ':is([data-locked])': 'saturate(0.55)' },
		pointerEvents: 'none',
		transitionProperty: 'box-shadow, scale',
		transitionDuration: motion.moderateDuration,
	},
	name: {
		position: 'absolute',
		bottom: 5,
		left: 7,
		color: { default: 'white', ':is([data-light])': 'oklch(0.3 0.05 225)' },
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		textShadow: {
			default: '0 1px 2px rgb(0 0 0 / 0.4)',
			':is([data-light])': 'none',
		},
	},
	badge: {
		position: 'absolute',
		top: 5,
		right: 5,
		display: 'grid',
		placeItems: 'center',
		width: 20,
		height: 20,
		borderRadius: shape.round,
		backgroundColor: {
			default: brand.accent,
			':is([data-locked] *)': colors.scrim,
		},
		boxShadow: {
			default: `0 0 0 2px ${colors.card}`,
			':is([data-locked] *)': 'none',
		},
		color: { default: brand.accentForeground, ':is([data-locked] *)': 'white' },
		opacity: {
			default: 0,
			':is([data-selected] *)': 1,
			':is([data-locked] *)': 1,
		},
		scale: {
			default: 0.6,
			':is([data-selected] *)': 1,
			':is([data-locked] *)': 1,
		},
		transitionProperty: 'opacity, scale',
		transitionDuration: motion.moderateDuration,
	},
	lasso: {
		zIndex: 2,
		borderWidth: 1.5,
		borderStyle: 'solid',
		borderColor: brand.accent,
		borderRadius: shape.mark,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 12%, transparent)`,
		pointerEvents: 'none',
	},
})

/** Drag across the photos to select; locked ones stay out, Shift adds to the selection. */
export default function LassoDemo() {
	return (
		<PhotoParts.Root {...stylex.props(s.photos)}>
			{(state) => (
				<>
					<p {...stylex.props(s.head)}>
						<span aria-live="polite">
							{state.count
								? `${state.count} ${state.count === 1 ? 'photo' : 'photos'} selected`
								: 'Drag across the photos'}
						</span>
						<PhotoParts.Clear {...stylex.props(s.clear)}>
							Clear
						</PhotoParts.Clear>
					</p>
					<For each={PHOTOS}>
						{(name) => (
							<PhotoParts.Photo
								value={name}
								{...stylex.props(s.photo, art[name.toLowerCase() as Art])}
							>
								<span
									{...stylex.props(s.name)}
									data-light={light.has(name) ? '' : undefined}
								>
									{name}
								</span>
								<span {...stylex.props(s.badge)} aria-hidden="true">
									<Show
										when={LOCKED.includes(name)}
										fallback={<IconCheck size={14} />}
									>
										<IconLock size={12} />
									</Show>
								</span>
							</PhotoParts.Photo>
						)}
					</For>
					<PhotoParts.Rect {...stylex.props(s.lasso)} />
				</>
			)}
		</PhotoParts.Root>
	)
}
