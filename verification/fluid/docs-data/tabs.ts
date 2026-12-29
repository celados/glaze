// FF Tabs docs page, "Basic" section (upstream app/docs/tabs/page.tsx).
// Shared by the Glaze story (stories/fluid/tabs.stories.tsx) and the
// reference case (reference/docs/tabs.tsx). Framework-free.

/** The page's `w-full` wrapper needs a width to fill, fixed so both sides match. */
export const tabsDocsFrame = { width: 560 } as const

export const tabsDocsTabs = [
	'Teamspaces',
	'Recents',
	'Favorites',
	'Shared',
] as const

/**
 * "With Icons" and "Active Label": the tabs with a leading Lucide icon each
 * (`useIcon` slots).
 */
export const tabsDocsIcons = [
	{ icon: 'square-library', label: 'Teamspaces' },
	{ icon: 'clock', label: 'Recents' },
	{ icon: 'star', label: 'Favorites' },
	{ icon: 'users', label: 'Shared' },
] as const
