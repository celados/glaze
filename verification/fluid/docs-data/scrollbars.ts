// FF Scrollbars docs page (upstream app/docs/scrollbars/page.tsx): the demo
// data of every example. Shared by the Glaze story
// (stories/fluid/scroll-area.stories.tsx) and the reference cases
// (reference/docs/scrollbars.tsx). Framework-free.

/**
 * The page's `w-full` demos (Horizontal, Double overflow) fill the preview
 * frame; the stage shrink-wraps, so both sides use this fixed frame.
 */
export const scrollbarsDocsFrame = { width: 640 } as const

export const scrollbarsDocsReleases = Array.from(
	{ length: 24 },
	(_, i) => `v1.${23 - i}.0 — maintenance release`,
)

export const scrollbarsDocsMonths = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
]

export const scrollbarsDocsCities = [
	'Amsterdam',
	'Berlin',
	'Copenhagen',
	'Dublin',
	'Helsinki',
	'Lisbon',
	'London',
	'Madrid',
	'Oslo',
	'Paris',
	'Prague',
	'Stockholm',
	'Vienna',
	'Warsaw',
	'Zurich',
]

/** Deterministic fake metric so the table renders identically on every pass. */
export function scrollbarsDocsMetric(row: number, col: number) {
	return (((row + 3) * (col + 7) * 37) % 900) + 100
}

/** "The problem": the captions under the two lists. */
export const scrollbarsDocsCaptions = {
	native:
		'MacOS scrollbar — hide until you scroll + clipped list without signifier',
	fluid: 'Fluid Functionalism — Refined scrollbars on hover + fade',
} as const
