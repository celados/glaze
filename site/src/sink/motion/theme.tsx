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
import { For } from 'solid-js'

import { ThemeParts, THEMES, themeName } from './theme-plan'

const s = stylex.create({
	theme: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 14,
		width: '100%',
		maxWidth: 250,
	},
	// `--swatch` is the shown theme (the event color, demo data).
	card: (swatch: string) => ({
		'--swatch': swatch,
		display: 'flex',
		alignItems: 'stretch',
		gap: 12,
		width: '100%',
		padding: 12,
		boxSizing: 'border-box',
		borderRadius: shape.panel,
		backgroundColor: `color-mix(in oklch, var(--swatch) 14%, ${colors.card})`,
		boxShadow: shadows.shadow4,
		transitionProperty: 'background-color',
		transitionDuration: motion.slowDuration,
	}),
	bar: {
		flex: 'none',
		width: 4,
		borderRadius: 4,
		backgroundColor: 'var(--swatch)',
		transitionProperty: 'background-color',
		transitionDuration: motion.slowDuration,
	},
	text: { display: 'flex', flexDirection: 'column', gap: 2 },
	title: { fontVariationSettings: font.semibold, lineHeight: 1.3 },
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	swatches: { display: 'flex', gap: 10 },
	swatch: {
		width: 30,
		height: 30,
		padding: 0,
		borderWidth: 0,
		borderRadius: '50%',
		backgroundColor: 'var(--swatch)',
		cursor: 'pointer',
		scale: {
			default: null,
			':is([data-previewing])': 1.12,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': 1.12,
			},
		},
		outlineWidth: {
			default: 0,
			':is([aria-checked="true"])': 2,
			':focus-visible': 2,
		},
		outlineStyle: 'solid',
		outlineColor: {
			default: 'var(--swatch)',
			':focus-visible': brand.focusRing,
		},
		outlineOffset: { default: 2, ':focus-visible': 4 },
		transitionProperty: 'scale',
		transitionDuration: motion.moderateDuration,
	},
	status: {
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
})

/** Hover a color (or arrow to it) to preview it on the event; click or Enter keeps it, leaving restores the saved one. */
export default function ThemePreview() {
	return (
		<ThemeParts.Root {...stylex.attrs(s.theme)}>
			{(state) => (
				<>
					<div {...stylex.attrs(s.card(THEMES[state.shown]!))}>
						<span {...stylex.attrs(s.bar)} />
						<span {...stylex.attrs(s.text)}>
							<span {...stylex.attrs(s.title)}>Sunday market run</span>
							<span {...stylex.attrs(s.meta)}>Sat 9:30 · Mercado</span>
						</span>
					</div>
					<ThemeParts.Group {...stylex.attrs(s.swatches)}>
						<For each={Object.keys(THEMES)}>
							{(key) => (
								<ThemeParts.Swatch value={key} {...stylex.attrs(s.swatch)} />
							)}
						</For>
					</ThemeParts.Group>
					<p {...stylex.attrs(s.status)} aria-live="polite">
						{state.previewing
							? `Trying ${themeName(state.shown)}`
							: `${themeName(state.shown)}, saved`}
					</p>
				</>
			)}
		</ThemeParts.Root>
	)
}
