// Derived from beUI knockout-bracket.tsx; see docs/provenance.md.
export type Team = {
	name: string
	/**
	 * Any square image URL — club crest, org mark, player photo. Wins over
	 * `code`. Drawn as-is on the card surface, so a transparent-background mark
	 * inked for one theme disappears in the other: ship artwork that reads on
	 * both, or pick the URL yourself from your theme state.
	 */
	logo?: string
	/**
	 * ISO 3166-1 alpha-2 code, loaded from flagcdn.com (England is gb-eng). Used
	 * when `logo` is absent.
	 */
	code?: string
}

export type MatchSide = {
	/** Null renders a TBD slot with a shield icon. */
	team: Team | null
	score: number | null
	/** Present on both sides to render Google-style shootout scores — 1 (3). */
	penalties?: number | null
}

export type Match = {
	id: string
	/** Kick-off day, already formatted. Omit it and the card drops the date row. */
	date?: string
	time?: string
	/** Omit it and a match with a `winner` counts as finished. */
	status?: 'finished' | 'upcoming'
	home: MatchSide
	away: MatchSide
	/** Decides the marker and which side dims. */
	winner?: 'home' | 'away'
	/**
	 * Replaces the derived result chip ("FT", "FT (P)") — e.g. "AET", "BO5",
	 * "Forfeit".
	 */
	badge?: string
}

export type Round = {
	/**
	 * Shown as the column header — "Round of 32", "Upper bracket final", "Last
	 * 8".
	 */
	name: string
	matches: Match[]
}

export interface KnockoutBracketProps {
	/**
	 * The whole draw, ordered widest round first. Any single-elimination
	 * tournament fits: each round holds half the matches of the one before it (16
	 * → 8 → 4 → 2 → 1) and `rounds[r].matches[k]` is fed by matches `2k` and `2k +
	 * 1` of the round before it. Two rounds are enough.
	 */
	rounds: Round[]
	/**
	 * Round shown as the leftmost column on mount. Defaults to 1, clamped to the
	 * valid range.
	 */
	initialRound?: number
	/** Third place play-off, rendered under the bracket instead of inside it. */
	thirdPlace?: Match
	/** Heading over `thirdPlace`. Defaults to "Third place play-off". */
	thirdPlaceLabel?: string
	class?: string
}

export const CARD_W = 250
export const CARD_H = 124
// Pocket (20) + stem (20) — matches the CSS `]` connector geometry.
export const GAP_X = 40
const GAP_Y = 20
const COL_W = CARD_W + GAP_X
const ROW = CARD_H + GAP_Y
export const VISIBLE_COLS = 3
// Breathing room baked into the computed layout so the base column isn't flush
// against the clip edge and connector nubs aren't shaved off.
export const PAD_X = 8
const PAD_Y = 12

export const clamp = (n: number, lo: number, hi: number) =>
	Math.min(hi, Math.max(lo, n))

// Column x-offset and window test — shared by the render pass and the memoized
// layout so the two can't drift. Module-level (stable identity) so the layout
// memo can call them without widening its dependency list.
export const colX = (r: number, page: number) => PAD_X + (r - page) * COL_W
export const isInWindow = (r: number, page: number, visibleCols: number) =>
	r >= page && r < page + visibleCols

type Connector = {
	key: string
	/** Feeder card right edge — left of the `]` pocket. */
	x: number
	/** Top feeder center Y. */
	y: number
	/** Distance between the two feeder centers. */
	height: number
	visible: boolean
}

export function bracketLayout(
	rounds: Round[],
	page: number,
	visibleCols: number,
) {
	const centers: number[][] = new Array(rounds.length)
	const base = rounds[page]
	if (!base) return { cy: [], containerHeight: 0, connectors: [] }
	centers[page] = base.matches.map((_, i) => PAD_Y + i * ROW + CARD_H / 2)
	for (let r = page + 1; r < rounds.length; r++) {
		const feeders = centers[r - 1]
		const row: number[] = []
		for (let k = 0; k < rounds[r].matches.length; k++) {
			const top = feeders[2 * k]
			if (top == null) {
				// A round with more matches than its feeders allow (an odd draw, a bye
				// left out) stacks a full row under the last card placed in this
				// round — a fixed rhythm from the top can land on top of a midpoint.
				const prev = row[k - 1]
				row[k] = prev == null ? PAD_Y + CARD_H / 2 : prev + ROW
			} else {
				row[k] = (top + (feeders[2 * k + 1] ?? top)) / 2
			}
		}
		centers[r] = row
	}
	// Behind rounds keep their natural spread (spacing halves each step out,
	// each match straddling its parent) instead of collapsing, so paging back
	// slides a formed column in from the left just as paging forward does.
	for (let r = page - 1; r >= 0; r--) {
		const half = ROW / 2 ** (page - r + 1)
		centers[r] = rounds[r].matches.map((_, i) => {
			const parent = centers[r + 1][Math.floor(i / 2)] ?? PAD_Y
			return parent + (i % 2 === 0 ? -half : half)
		})
	}

	const list: Connector[] = []
	for (let r = 1; r < rounds.length; r++) {
		const feederRight = colX(r - 1, page) + CARD_W
		const visible =
			isInWindow(r, page, visibleCols) && isInWindow(r - 1, page, visibleCols)
		rounds[r].matches.forEach((_, k) => {
			const yTop = centers[r - 1][2 * k] ?? centers[r][k]
			const yBot = centers[r - 1][2 * k + 1] ?? yTop
			list.push({
				key: `${r}-${k}`,
				x: feederRight,
				y: yTop,
				height: Math.max(0, yBot - yTop),
				visible,
			})
		})
	}

	// Measured, not derived from the base count: a fallback-stacked round can
	// run past the base column, and the stage clips its overflow.
	// Seeded with one card's center so an empty round yields a real height
	// rather than -Infinity.
	const lowest = Math.max(
		PAD_Y + CARD_H / 2,
		...centers.slice(page, page + visibleCols).flat(),
	)
	return {
		cy: centers,
		containerHeight: lowest + CARD_H / 2 + PAD_Y,
		connectors: list,
	}
}
