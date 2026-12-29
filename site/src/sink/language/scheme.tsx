import { IconMonitor, IconMoon, IconSun } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	layer,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { brands, grays } from '@celados/glaze/tokens/catalog'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

import { type Scheme, SchemeOption, SchemeRoot } from './scheme-plan'
import { createMedia } from './shared'

const SCHEME_KEY = 'lg-scheme'
const SCHEMES = [
	{ value: 'light', label: 'Light', icon: IconSun },
	{ value: 'dark', label: 'Dark', icon: IconMoon },
	{ value: 'system', label: 'Auto', icon: IconMonitor },
] as const

function readScheme(): Scheme {
	try {
		const saved = localStorage.getItem(SCHEME_KEY)
		return saved === 'light' || saved === 'dark' || saved === 'system'
			? saved
			: 'dark'
	} catch {
		return 'dark'
	}
}

const checked = ':is([data-checked])'

const s = stylex.create({
	scope: {
		colorScheme: colors.scheme,
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 14,
		width: '100%',
		maxWidth: 260,
		boxSizing: 'border-box',
		padding: 16,
		borderRadius: shape.panel,
		backgroundColor: colors.background,
		color: colors.foreground,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		transitionProperty: {
			default: 'background-color, color, box-shadow',
			'@media (prefers-reduced-motion: reduce)': 'none',
		},
		transitionDuration: motion.slowDuration,
		transitionTimingFunction: 'ease-out',
	},
	ticket: {
		position: 'relative',
		width: '100%',
		boxSizing: 'border-box',
		paddingBlock: 10,
		paddingInline: '18px 14px',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		color: colors.cardForeground,
	},
	stripe: {
		position: 'absolute',
		insetBlock: 10,
		insetInlineStart: 8,
		width: 3,
		borderRadius: 2,
		backgroundColor: brand.accent,
	},
	train: {
		margin: 0,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	route: {
		margin: 0,
		fontSize: 15,
		fontVariationSettings: font.semibold,
		lineHeight: 1.35,
	},
	meta: {
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	picker: {
		display: 'flex',
		gap: 2,
		padding: 3,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
	},
	option: {
		display: 'flex',
		alignItems: 'center',
		gap: 5,
		height: 28,
		paddingBlock: 0,
		paddingInline: 11,
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: { default: 'transparent', [checked]: layer.indicator },
		color: { default: colors.mutedForeground, [checked]: colors.foreground },
		boxShadow: { default: null, [checked]: shadows.indicator },
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		transitionProperty: 'background-color, color',
		transitionDuration: motion.moderateDuration,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
})

/** A scope with its own scheme: light, dark, or the system's, kept in this browser. */
export default function SchemeScope() {
	// The server can't read this browser's choice: it renders the default and the saved one follows.
	const [scheme, setScheme] = createSignal<Scheme>('dark')
	const systemDark = createMedia('(prefers-color-scheme: dark)')
	const resolved = () =>
		scheme() === 'system' ? (systemDark() ? 'dark' : 'light') : scheme()

	onSettled(() => {
		setScheme(readScheme())
	})

	function choose(next: string) {
		setScheme(next as Scheme)
		try {
			localStorage.setItem(SCHEME_KEY, next)
		} catch {
			// Storage can be unavailable, like in a private window. The choice still applies.
		}
	}

	return (
		<div
			data-scheme={resolved()}
			{...stylex.props(
				...grays[resolved() === 'dark' ? 'slate' : 'sand'][resolved()],
				...brands[resolved() === 'dark' ? 'amber' : 'orange'][resolved()],
				s.scope,
			)}
		>
			<div {...stylex.props(s.ticket)}>
				<span aria-hidden="true" {...stylex.props(s.stripe)} />
				<p {...stylex.props(s.train)}>Nightjet 466</p>
				<p {...stylex.props(s.route)}>Wien Hbf → Venezia</p>
				<p {...stylex.props(s.meta)}>Couchette 4 · 21:27</p>
			</div>
			<SchemeRoot
				value={scheme()}
				onValueChange={choose}
				aria-label="Color scheme"
				{...stylex.props(s.picker)}
			>
				<For each={SCHEMES}>
					{(option) => (
						<SchemeOption value={option.value} {...stylex.props(s.option)}>
							<option.icon size={14} aria-hidden="true" />
							{option.label}
						</SchemeOption>
					)}
				</For>
			</SchemeRoot>
		</div>
	)
}
