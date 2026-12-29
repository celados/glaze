import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled, untrack } from 'solid-js'

import {
	Banner,
	BannerDescription,
	BannerTitle,
} from '../../src/components/banner'
import { Checkbox } from '../../src/components/checkbox'
import { Switch } from '../../src/components/switch'
import { brandRoles } from '../../src/styles/brand-roles.stylex'
import { grayRoles } from '../../src/styles/gray-roles.stylex'
import { themes } from '../../src/styles/themes.stylex'
import { colors, font, surfaces } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { celadosGray, celadosScale, site } from './celados-tokens.stylex'

// The application token contract (README "Application tokens") on a
// celados.com-style hero: Glaze's `system` mode bundle, the app's own brand
// scale with the stock `brandRoles`, and the app's product tokens
// (celados-tokens.stylex.ts). An app applies these on <html>; the story
// applies them on a region because the Storybook decorator owns <html>.
//
// `scheme` is the region's `color-scheme`: `light dark` follows the OS
// (prefers-color-scheme), `light` / `dark` is what next-themes writes on <html>
// (`style.colorScheme`, next to its `.dark` class). The toggle does exactly
// that write, so the region switches with no theme class swapped.

type Scheme = 'light dark' | 'light' | 'dark'
// `neutrals: 'app'` swaps Glaze's neutral mode bundle for `grayRoles` over the
// site's own `celadosGray`: Glaze's surfaces, text and borders then read the
// site palette, and the brand keeps primary actions and checked controls.
type Args = { scheme: Scheme; neutrals?: 'glaze' | 'app' }

const meta = { title: 'Foundations/App Tokens' } satisfies Meta

export default meta

const s = stylex.create({
	region: {
		minHeight: '100dvh',
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		gap: 32,
		padding: 48,
		backgroundColor: site.page,
		color: site.body,
		fontFamily: font.sans,
	},
	eyebrow: {
		alignSelf: 'flex-start',
		paddingBlock: 4,
		paddingInline: 12,
		borderRadius: 999,
		backgroundColor: site.highlight,
		color: colors.foreground,
		fontSize: 13,
	},
	hero: {
		margin: 0,
		maxWidth: '12ch',
		color: site.ink,
		fontSize: site.hero,
		fontWeight: 600,
		letterSpacing: '-0.03em',
		lineHeight: 1.02,
	},
	lead: { margin: 0, maxWidth: '40ch', fontSize: site.lead, lineHeight: 1.6 },
	actions: { display: 'flex', flexWrap: 'wrap', gap: 12 },
	// A marketing CTA: the Glaze button recipe, the app's CTA geometry.
	cta: {
		height: site.ctaHeight,
		paddingInline: site.ctaPx,
		fontSize: site.ctaText,
	},
	panel: {
		display: 'grid',
		gap: 16,
		maxWidth: 520,
		padding: 24,
		borderRadius: 24,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: site.line,
		backgroundColor: site.canvas,
	},
	// Glaze's own neutral roles, to show which palette they read.
	probe: {
		padding: 12,
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: surfaces.surface3,
		color: colors.mutedForeground,
	},
})

function AppTokensHero(props: Args) {
	const [scheme, setScheme] = createSignal<Scheme>(untrack(() => props.scheme))
	const [ready, setReady] = createSignal(false)
	onSettled(() => {
		setReady(true)
	})
	const dark = () =>
		scheme() === 'dark' ||
		(scheme() === 'light dark' &&
			matchMedia('(prefers-color-scheme: dark)').matches)
	const root = () =>
		stylex.attrs(
			...(props.neutrals === 'app'
				? [...grayRoles.system, celadosGray]
				: themes.system),
			celadosScale,
			brandRoles,
			s.region,
		)
	return (
		<div
			data-ready={ready() ? '' : undefined}
			data-app-region=""
			class={`${root().class} ${dark() ? 'dark' : ''}`}
			style={{ 'color-scheme': scheme() }}
		>
			<span data-highlight="" {...stylex.attrs(s.eyebrow)}>
				Celados Studio
			</span>
			<h1 {...stylex.attrs(s.hero)}>Software that ships itself</h1>
			<p {...stylex.attrs(s.lead)}>
				Product tokens on top of Glaze: one palette, one type ladder, both
				modes.
			</p>
			<div {...stylex.attrs(s.actions)}>
				<button type="button" data-cta="" {...button({}, s.cta)}>
					Get started
				</button>
				<button
					type="button"
					data-toggle=""
					{...button({ variant: 'secondary' }, s.cta)}
					onClick={() => setScheme(dark() ? 'light' : 'dark')}
				>
					{dark() ? 'Light mode' : 'Dark mode'}
				</button>
			</div>
			<div {...stylex.attrs(s.panel)}>
				<Switch label="Email me release notes" defaultChecked />
				<Checkbox label="I agree to the terms" defaultChecked />
				<div data-probe="" {...stylex.attrs(s.probe)}>
					Glaze surface, muted text and border
				</div>
				<Banner status="warning">
					<BannerTitle>Status colors are Glaze's</BannerTitle>
					<BannerDescription>
						warning, success, info and danger follow the mode too.
					</BannerDescription>
				</Banner>
			</div>
		</div>
	)
}

const story = (
	scheme: Scheme,
	neutrals: Args['neutrals'] = 'glaze',
): StoryObj<Args> => ({
	args: { scheme, neutrals },
	argTypes: {
		scheme: {
			control: 'inline-radio',
			options: ['light dark', 'light', 'dark'],
		},
		neutrals: { control: 'inline-radio', options: ['glaze', 'app'] },
	},
	parameters: { controls: { disable: false } },
	render: (args) => (
		<AppTokensHero scheme={args.scheme} neutrals={args.neutrals} />
	),
})

/** `color-scheme: light dark`: the region follows prefers-color-scheme. */
export const FollowsSystem = story('light dark')
/** Next-themes' dark pick: `color-scheme: dark` set on the root by the switcher. */
export const ClassDark = story('dark')
/**
 * The site's own neutrals (`grayRoles.system` over `celadosGray`), following
 * prefers-color-scheme.
 */
export const OwnNeutrals = story('light dark', 'app')
