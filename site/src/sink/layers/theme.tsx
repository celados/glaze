import type { BrandId, GrayId } from '@celados/glaze/tokens/catalog'

import {
	IconChartSpline,
	IconCheck,
	IconHome,
	IconMonitor,
	IconMoon,
	IconSun,
	IconUsers,
} from '@celados/glaze/icons'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { brands, grays } from '@celados/glaze/tokens/catalog'
import * as stylex from '@stylexjs/stylex'
import {
	createColorScheme,
	createLocalStorage,
	createPreference,
} from '@ui-sdk/core'
import { Preferences, usePreference } from '@ui-sdk/solid/preferences'
import { For, useContext } from 'solid-js'

import { SettingsContext } from '../../lib/settings-context'

const accents = ['iris', 'moss', 'ember'] as const
type Accent = (typeof accents)[number]
type Scheme = 'light' | 'dark' | 'system'

const accentLabels: Record<Accent, string> = {
	iris: 'Iris',
	moss: 'Moss',
	ember: 'Ember',
}

/** Upstream's accents as Glaze brands. */
const accentBrands: Record<Accent, BrandId> = {
	iris: 'iris',
	moss: 'jade',
	ember: 'orange',
}

const revenueBars = [38, 52, 44, 61, 57, 72, 66, 84]

const appStats = [
	{ label: 'Orders', value: '1,284' },
	{ label: 'Refunds', value: '12' },
	{ label: 'Avg. order', value: '$37.50' },
]

const customers = [
	{ initials: 'MO', name: 'Mira Okafor', amount: '$1,240' },
	{ initials: 'TL', name: 'Tomás Lindqvist', amount: '$860' },
	{ initials: 'AS', name: 'Aiko Sato', amount: '$615' },
]

/** The preview's theme: the page's gray in the chosen scheme, the chosen accent as the brand. */
function previewTheme(gray: GrayId, scheme: Scheme, accent: Accent) {
	return [...grays[gray][scheme], ...brands[accentBrands[accent]][scheme]]
}

/** A swatch wears its accent's brand in the page's mode. */
function swatchTheme(accent: Accent, mode: Scheme) {
	return brands[accentBrands[accent]][mode]
}

const fade = {
	transitionProperty: 'background-color, border-color, color',
	transitionDuration: '240ms',
	transitionTimingFunction: 'ease-out',
} as const

const s = stylex.create({
	theme: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minHeight: 0,
	},
	bar: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 10,
	},
	// The paper tone is the control's own muted fill: a darker track keeps it visible.
	track: {
		backgroundColor: `color-mix(in oklab, ${colors.cardForeground} 7%, transparent)`,
	},
	swatches: { display: 'flex', gap: 6 },
	swatch: {
		display: 'grid',
		placeItems: 'center',
		width: 24,
		height: 24,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: brand.primary,
		color: brand.primaryForeground,
		cursor: 'pointer',
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		scale: { default: 1, ':active': 0.92 },
		transitionProperty: 'scale',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: 'ease-out',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	check: {
		opacity: { default: 0, ':is([aria-pressed="true"] *)': 1 },
		transitionProperty: 'opacity',
		transitionDuration: motion.moderateDuration,
	},
	status: {
		marginBlock: '-2px 0',
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	app: {
		flex: 1,
		minHeight: 0,
		display: 'grid',
		gridTemplateColumns: 'minmax(96px, 30%) 1fr',
		overflow: 'hidden',
		borderRadius: shape.container,
		colorScheme: colors.scheme,
		backgroundColor: colors.background,
		color: colors.foreground,
		boxShadow: `0 0 0 1px ${colors.border}, 0 10px 24px -16px ${colors.scrim}`,
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		lineHeight: 1.35,
		...fade,
	},
	// A `system` bundle leaves `color-scheme` to the app: follow the device, not the page.
	followDevice: { colorScheme: 'light dark' },
	side: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		paddingBlock: 12,
		paddingInline: 8,
		backgroundColor: colors.muted,
		borderInlineEndWidth: 1,
		borderInlineEndStyle: 'solid',
		borderInlineEndColor: colors.border,
		...fade,
	},
	logo: {
		width: 22,
		height: 22,
		marginBlock: '0 10px',
		marginInline: 6,
		borderRadius: shape.small,
		backgroundColor: brand.accent,
	},
	nav: {
		display: 'flex',
		alignItems: 'center',
		gap: 7,
		height: 28,
		paddingInline: 8,
		borderRadius: shape.small,
		color: colors.mutedForeground,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
	},
	navCurrent: { backgroundColor: brand.soft, color: colors.foreground },
	navIcon: { flex: 'none' },
	navIconCurrent: { color: brand.text },
	me: {
		display: 'flex',
		alignItems: 'center',
		gap: 7,
		marginTop: 'auto',
		paddingInline: 6,
		color: colors.mutedForeground,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
	},
	main: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		minWidth: 0,
		padding: 14,
	},
	head: {
		display: 'flex',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 8,
	},
	headText: { display: 'flex', flexDirection: 'column' },
	kicker: { color: colors.mutedForeground },
	figure: {
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
		letterSpacing: '-0.01em',
		fontVariantNumeric: 'tabular-nums',
	},
	delta: {
		paddingBlock: 2,
		paddingInline: 7,
		borderRadius: shape.round,
		backgroundColor: brand.soft,
		color: brand.text,
		fontVariationSettings: font.semibold,
	},
	stats: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'repeat(3, minmax(0, 1fr))',
			'@media (max-width: 640px)': 'repeat(2, minmax(0, 1fr))',
		},
		gap: 6,
	},
	card: {
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.small,
		backgroundColor: colors.card,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		...fade,
	},
	stat: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		paddingBlock: 7,
		paddingInline: 9,
	},
	thirdStat: {
		display: { default: 'flex', '@media (max-width: 640px)': 'none' },
	},
	statValue: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
	},
	chart: {
		flex: 1,
		minHeight: 40,
		display: 'flex',
		alignItems: 'flex-end',
		gap: 6,
		paddingBottom: 2,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	chartBar: {
		flex: 1,
		borderStartStartRadius: 4,
		borderStartEndRadius: 4,
		backgroundColor: brand.soft,
		...fade,
	},
	barLast: { backgroundColor: brand.accent },
	rows: { display: 'flex', flexDirection: 'column', gap: 6 },
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingBlock: 7,
		paddingInline: 8,
	},
	avatar: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 22,
		height: 22,
		borderRadius: shape.round,
		backgroundColor: brand.soft,
		color: brand.text,
		fontSize: typography.fontSize1,
		fontVariationSettings: font.bold,
	},
	amount: {
		marginInlineStart: 'auto',
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
})

/** Light, dark or system plus an accent, each a saved preference that themes only the preview. */
export default function Theme() {
	// Per instance: the page is server-rendered, and a module would share these across requests.
	const colorScheme = createColorScheme({
		storage: createLocalStorage('sink-layers-scheme'),
	})
	const accent = createPreference({
		values: accents,
		defaultValue: 'iris',
		attribute: 'data-accent',
		storage: createLocalStorage('sink-layers-accent'),
	})
	// The server's state until mounted, then the saved one: hydration matches.
	const scheme = usePreference(colorScheme)
	const accentState = usePreference(accent)
	const settings = useContext(SettingsContext)!.settings

	const status = () => {
		const state = scheme()
		if (state.value !== 'system') return 'Saved in this browser'
		if (state.system === 'unknown') return 'Follows your system'
		return `Your system is ${state.system} right now`
	}

	return (
		<div {...stylex.attrs(s.theme)}>
			<div {...stylex.attrs(s.bar)}>
				<SegmentedControl
					aria-label="Theme"
					size="compact"
					styles={s.track}
					value={scheme().value}
					onValueChange={(value) => {
						if (value) colorScheme.set(value)
					}}
				>
					<SegmentedControlItem value="light" label="Light" icon={IconSun} />
					<SegmentedControlItem value="dark" label="Dark" icon={IconMoon} />
					<SegmentedControlItem
						value="system"
						label="System"
						icon={IconMonitor}
					/>
				</SegmentedControl>
				<div {...stylex.attrs(s.swatches)} role="group" aria-label="Accent">
					<For each={accents}>
						{(name) => (
							<button
								type="button"
								{...stylex.attrs(
									...swatchTheme(name, settings().mode),
									s.swatch,
								)}
								aria-label={accentLabels[name]}
								aria-pressed={accentState().value === name ? 'true' : 'false'}
								onClick={() => accent.set(name)}
							>
								<IconCheck
									size={11}
									aria-hidden="true"
									{...stylex.attrs(s.check)}
								/>
							</button>
						)}
					</For>
				</div>
			</div>
			<p {...stylex.attrs(s.status)} aria-live="polite">
				{status()}
			</p>
			<Preferences preferences={[colorScheme, accent]}>
				<div
					role="img"
					aria-label="Preview"
					{...stylex.attrs(
						...previewTheme(
							settings().gray,
							scheme().value,
							accentState().value,
						),
						s.app,
						scheme().value === 'system' && s.followDevice,
					)}
				>
					<div {...stylex.attrs(s.side)} aria-hidden="true">
						<span {...stylex.attrs(s.logo)} />
						<span {...stylex.attrs(s.nav, s.navCurrent)}>
							<IconHome
								size={13}
								{...stylex.attrs(s.navIcon, s.navIconCurrent)}
							/>
							Home
						</span>
						<span {...stylex.attrs(s.nav)}>
							<IconChartSpline size={13} {...stylex.attrs(s.navIcon)} />
							Reports
						</span>
						<span {...stylex.attrs(s.nav)}>
							<IconUsers size={13} {...stylex.attrs(s.navIcon)} />
							Customers
						</span>
						<span {...stylex.attrs(s.me)}>
							<span {...stylex.attrs(s.avatar)}>JB</span>
							Jo Berg
						</span>
					</div>
					<div {...stylex.attrs(s.main)} aria-hidden="true">
						<span {...stylex.attrs(s.head)}>
							<span {...stylex.attrs(s.headText)}>
								<span {...stylex.attrs(s.kicker)}>This quarter</span>
								<span {...stylex.attrs(s.figure)}>$48,210</span>
							</span>
							<span {...stylex.attrs(s.delta)}>+12.4%</span>
						</span>
						<span {...stylex.attrs(s.stats)}>
							<For each={appStats}>
								{(stat, index) => (
									<span
										{...stylex.attrs(
											s.card,
											s.stat,
											index() === 2 && s.thirdStat,
										)}
									>
										<span {...stylex.attrs(s.kicker)}>{stat.label}</span>
										<span {...stylex.attrs(s.statValue)}>{stat.value}</span>
									</span>
								)}
							</For>
						</span>
						<span {...stylex.attrs(s.chart)}>
							<For each={revenueBars}>
								{(height, index) => (
									<span
										{...stylex.attrs(
											s.chartBar,
											index() === revenueBars.length - 1 && s.barLast,
										)}
										style={{ height: `${height}%` }}
									/>
								)}
							</For>
						</span>
						<span {...stylex.attrs(s.rows)}>
							<For each={customers}>
								{(customer) => (
									<span {...stylex.attrs(s.card, s.row)}>
										<span {...stylex.attrs(s.avatar)}>{customer.initials}</span>
										{customer.name}
										<span {...stylex.attrs(s.amount)}>{customer.amount}</span>
									</span>
								)}
							</For>
						</span>
					</div>
				</div>
			</Preferences>
		</div>
	)
}
