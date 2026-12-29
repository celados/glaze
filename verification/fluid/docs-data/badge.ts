// Content of the FF Badge docs page (upstream app/docs/badge/page.tsx):
// the "Solid" and "Dot" rows (the same five labels) and the "Colors" grids.
// Shared by the Glaze stories (stories/fluid/badge.stories.tsx) and the
// reference cases (reference/docs/badge.tsx). Framework-free.

/**
 * The "Colors" section wraps inside a 560px column (the page's preview width);
 * the stage shrink-wraps, so both sides fix it.
 */
export const badgeDocsColorsFrame = { width: 560 } as const

export const badgeDocsSolid = [
	{ color: 'violet', label: 'Fiction' },
	{ color: 'amber', label: 'Science' },
	{ color: 'green', label: 'Philosophy' },
	{ color: 'blue', label: 'History' },
	{ color: 'rose', label: 'Poetry' },
] as const

/** Section "Colors": `Object.keys(badgeColors)`, FF's order. */
export const badgeDocsColors = [
	'gray',
	'red',
	'orange',
	'amber',
	'yellow',
	'lime',
	'green',
	'emerald',
	'teal',
	'cyan',
	'blue',
	'indigo',
	'violet',
	'purple',
	'fuchsia',
	'pink',
	'rose',
] as const
