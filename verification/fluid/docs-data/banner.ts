// Content of the FF Banner docs page (upstream app/docs/banner/page.tsx,
// lib/docs/playgrounds/banner.tsx), shared by the Glaze stories
// (stories/fluid/banner.stories.tsx, banner-docs.tsx) and the reference cases
// (reference/docs/banner.tsx). Framework-free.

/**
 * The preview's `max-w-[560px]` column; the stage shrink-wraps, so both sides
 * fix it.
 */
export const bannerDocsFrame = { width: 560 } as const

/** Section frames: the demos' `w-full max-w-[...]` columns. */
export const bannerDocsFrames = {
	statuses: 560,
	actions: 520,
	fixed: 560,
	icon: 520,
} as const

export const bannerDocsStatuses = [
	'default',
	'info',
	'success',
	'warning',
	'error',
] as const
export type BannerDocsStatus = (typeof bannerDocsStatuses)[number]

/** `BANNER_COPY`. */
export const bannerDocsCopyByStatus = {
	default: {
		title: 'Banner is new in Fluid Functionalism',
		description:
			'5 statuses, 2 contrasts and a dismiss that collapses its height.',
		primary: 'Read the docs',
		secondary: 'Changelog',
		ghost: 'Not now',
	},
	info: {
		title: 'The registry has new components',
		description: 'Run the install command again to pull the latest versions.',
		primary: 'Copy command',
		secondary: "What's new",
		ghost: 'Later',
	},
	success: {
		title: 'Fluid Functionalism is installed',
		description: 'Button, Card and Dialog were added to components/ui.',
		primary: 'Open the docs',
		secondary: 'Add more',
		ghost: 'Share',
	},
	warning: {
		title: 'Inter is missing its opsz axis',
		description:
			'Labels shift when their weight changes. Add axes: ["opsz"] to your next/font call.',
		primary: 'Show the fix',
		secondary: 'Read the guide',
		ghost: 'Ignore',
	},
	error: {
		title: "Couldn't reach the registry",
		description:
			"shadcn couldn't fetch button.json from fluidfunctionalism.com.",
		primary: 'Retry',
		secondary: 'Status page',
		ghost: 'Report issue',
	},
} as const satisfies Record<BannerDocsStatus, Record<string, string>>

/** The Playground's default state, also the Storybook args of its story. */
export const bannerDocsDefaults = {
	variant: 'inline',
	status: 'success',
	contrast: 'low',
	description: true,
	primary: true,
	secondary: true,
	ghost: false,
	dismissible: true,
} as const satisfies Record<string, string | boolean>
export type BannerDocsArgs = {
	variant: 'inline' | 'fixed'
	status: BannerDocsStatus
	contrast: 'low' | 'high'
	description: boolean
	primary: boolean
	secondary: boolean
	ghost: boolean
	dismissible: boolean
}

/**
 * The skeleton lines around the inline banner (`SkeletonLines widths={[45]}`,
 * `[85, 60]`), in percent.
 */
export const bannerDocsSkeleton = { above: [45], below: [85, 60] } as const

/** `MockPage`'s scrolling rows, in percent. */
export const bannerDocsMockRows = [
	92, 84, 88, 60, 95, 78, 86, 70, 50, 90, 82, 94, 66, 88, 74, 58,
] as const

/** `MockPage` heights: the Playground's fixed variant and the "Fixed" section. */
export const bannerDocsMockHeights = { playground: 280, fixed: 300 } as const

/** Labels of the "Statuses" section. */
export const bannerDocsStatusLabels = {
	default: 'Default',
	info: 'Info',
	success: 'Success',
	warning: 'Warning',
	error: 'Error',
} as const
