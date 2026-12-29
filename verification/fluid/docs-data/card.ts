// Content of the FF Card docs page (upstream app/docs/card/page.tsx,
// lib/docs/playgrounds/card.tsx, lib/preset/card-options.ts), shared by the
// Glaze stories (stories/fluid/card.stories.tsx, card-docs.tsx) and the
// reference cases (reference/docs/card.tsx). Framework-free.

/**
 * The preview's `max-w-[560px]` column; the stage shrink-wraps, so both sides
 * fix it.
 */
export const cardDocsFrame = { width: 560 } as const

/** Section frames: the demos' `w-full max-w-[...]` columns. */
export const cardDocsFrames = {
	basic: 520,
	grid: 560,
	outlined: 520,
	separated: 560,
	compose: 300,
	selected: 520,
} as const

/**
 * `CARD_ITEMS`; `icon` is the Lucide name the icon context resolves. The
 * Playground shows the first four (six at three columns).
 */
export const cardDocsAllItems = [
	{
		icon: 'circle',
		title: 'Fluid motion',
		description: 'Spring-tuned transitions calibrated across three tiers',
	},
	{
		icon: 'shield',
		title: 'Accessible by default',
		description: 'Focus-visible rings and ARIA roles in every part',
	},
	{
		icon: 'palette',
		title: 'Yours to theme',
		description: 'Swap radius, icons, and primitive at runtime',
	},
	{
		icon: 'moon',
		title: 'Dark mode ready',
		description: 'Tokens adapt to light and dark automatically',
	},
	{
		icon: 'search',
		title: 'Fluid hover',
		description: 'A magnetic highlight previews where a click lands',
	},
	{
		icon: 'lightbulb',
		title: 'Drop-in registry',
		description: 'Install any component with one shadcn command',
	},
] as const

/**
 * The four cards every section composes (`useFeatures`, = the first four
 * items).
 */
export const cardDocsItems = cardDocsAllItems.slice(0, 4)

/**
 * The Playground's default state (`DEFAULT_CARD_STATE`), also the Storybook
 * args of its story.
 */
export const cardDocsDefaults = {
	media: 'icon',
	description: true,
	primaryBtn: false,
	secondaryBtn: false,
	ghostBtn: false,
	orientation: 'card',
	columns: 2,
	border: 'none',
	separated: false,
	fluidHover: true,
	selected: false,
} as const satisfies Record<string, string | number | boolean>
export type CardDocsArgs = {
	media: 'icon' | 'logo' | 'image' | 'none'
	description: boolean
	primaryBtn: boolean
	secondaryBtn: boolean
	ghostBtn: boolean
	orientation: 'card' | 'inline'
	columns: 1 | 2 | 3
	border: 'none' | 'outlined'
	separated: boolean
	fluidHover: boolean
	selected: boolean
}

/** Section "Fully yours": the promo card's copy. */
export const cardDocsPromo = {
	title: 'Meet the new Card component',
	features: [
		{
			icon: 'paintbrush',
			title: 'Always pixel-perfect',
			description:
				'Renders your design exactly \u2014 token-driven and crisp in light and dark, at any radius',
		},
		{
			icon: 'square-library',
			title: 'Stacked, inline, or grid',
			description:
				'One compositional API \u2014 borderless by default, with separated tiles or a shared frame',
		},
	],
} as const

/**
 * `CARD_BANNER` / `CARD_THUMB`, the playground's inline images (not shown in
 * the default state).
 */
export const cardDocsBanner =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='180'%3E%3Cdefs%3E%3CradialGradient id='a' cx='12%25' cy='16%25' r='70%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.9'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='b' cx='90%25' cy='12%25' r='65%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.45'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='c' cx='82%25' cy='94%25' r='75%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.8'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='d' cx='24%25' cy='90%25' r='68%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.55'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='320' height='180' fill='%23ffffff'/%3E%3Crect width='320' height='180' fill='%236B97FF' fill-opacity='0.2'/%3E%3Crect width='320' height='180' fill='url(%23a)'/%3E%3Crect width='320' height='180' fill='url(%23b)'/%3E%3Crect width='320' height='180' fill='url(%23c)'/%3E%3Crect width='320' height='180' fill='url(%23d)'/%3E%3C/svg%3E"
export const cardDocsThumb =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cdefs%3E%3CradialGradient id='a' cx='20%25' cy='18%25' r='80%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.95'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='b' cx='86%25' cy='14%25' r='75%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.5'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='c' cx='72%25' cy='94%25' r='85%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.85'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='40' height='40' fill='%23ffffff'/%3E%3Crect width='40' height='40' fill='%236B97FF' fill-opacity='0.35'/%3E%3Crect width='40' height='40' fill='url(%23a)'/%3E%3Crect width='40' height='40' fill='url(%23b)'/%3E%3Crect width='40' height='40' fill='url(%23c)'/%3E%3C/svg%3E"
