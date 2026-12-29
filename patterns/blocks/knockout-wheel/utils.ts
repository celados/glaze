import type { Team, MatchSide, Match, Round } from '../knockout-bracket/utils'
export const SIZE = 760
export const CENTER = SIZE / 2
// Solid trophy glyph drawn in a 24-unit box.
export const TROPHY_SIZE = 24
// Art: the champion's gold, the same in every theme (the recipe's `trophy` fill
// in knockout-wheel.stylex.ts repeats it; StyleX cannot import a TS constant).
export const TROPHY_GOLD = 'oklch(78% .18 75)'
export const TROPHY_PATH =
	'M5 1h12v3h3a2 2 0 0 1 2 2c0 3.3-2.2 5.6-5.2 6A6 6 0 0 1 12 15a6 6 0 0 1-4.8-2.9C4.2 11.6 2 9.3 2 6a2 2 0 0 1 2-2h1V1Zm0 5H4c0 1.9 1.1 3.2 2.6 3.7A12 12 0 0 1 5 6Zm14 0h-1a12 12 0 0 1-1.6 3.7C17.9 9.2 19 7.9 19 6ZM9 16.5h6V19h2.5v2h-11v-2H9v-2.5Z'
// Clears the hub's top edge. The hub's two feeders sit on the horizontal, so
// the space directly above it is always free.
export const TROPHY_GAP = 6
// Outermost ring. The remaining 62px of the box absorbs the largest node plus
// its ring stroke, so nothing clips at the viewBox edge.
export const OUTER_R = 318
export const HUB_R = 34
// Nodes grow outward so the crowded outer ring still reads at small sizes.
const NODE_MIN = 14.2
const NODE_STEP = 2.2
// Initials floor, in viewBox units. The stage never goes below 32rem against a
// 760-unit box (scale ~0.674), so 15 units is ~10px on screen — under that, two
// letters are a smudge. `node.r * 0.8` alone puts the inner ring at 7.6px.
export const INITIALS_MIN = 15
// Siblings pull slightly toward their parent, opening a lane between subtrees.
const SIBLING_GAP = 0.9
// Puts the hub's two feeders on the horizontal, where there's room for them.
const HUB_ANGLE = 90

// Math.sin/cos are implementation-defined down in the last digits, so the SSR
// engine and the browser disagree and hydration reports a mismatch on every
// coordinate. Quantizing well below sub-pixel makes both agree exactly.
const quantize = (n: number) => Math.round(n * 1e3) / 1e3

const polar = (radius: number, deg: number) => {
	const rad = (deg * Math.PI) / 180
	return {
		x: quantize(CENTER + radius * Math.cos(rad)),
		y: quantize(CENTER + radius * Math.sin(rad)),
	}
}

const point = (radius: number, deg: number) => {
	const { x, y } = polar(radius, deg)
	return `${x.toFixed(2)} ${y.toFixed(2)}`
}

// Fixed precision so the server and client render byte-identical style strings.
// Raw floats serialize differently across the two and trip a hydration mismatch.
export const pct = (value: number) => `${((value / SIZE) * 100).toFixed(4)}%`

export type WheelNode = {
	id: string
	parentId: string | null
	depth: number
	/** Position around the wheel, in degrees. Orders arrow-key navigation. */
	angle: number
	x: number
	y: number
	r: number
	team: Team | null
	label: string
	/** Round the node's match belongs to; null on the rim, which holds teams. */
	round: string | null
}

type WheelLink = {
	id: string
	d: string
	depth: number
}

// Names and round labels are single ideas, so they wrap as a unit. Without this
// "Round of 16" strands a lone "16" on the next line.
export const keepTogether = (text: string) => text.replace(/ /g, ' ')

const teamName = (side: MatchSide) => keepTogether(side.team?.name ?? 'TBD')

/** A `logo` is used as given; a country `code` loads a flag from flagcdn.com. */
export const crestSrc = (team: Team) =>
	team.logo ?? (team.code ? `https://flagcdn.com/w80/${team.code}.png` : null)

/**
 * Two-letter stand-in when a team has no artwork — "Real Madrid" → RM. Spread,
 * not `word[0]`: an emoji or astral first character is a surrogate pair and
 * indexing it renders a replacement glyph.
 */
export const initials = (name: string) =>
	name
		.split(/\s+/)
		.slice(0, 2)
		.map((word) => [...word][0])
		.join('')
		.toUpperCase()

/**
 * Teams · score, in the order they were played. The round is prepended by the
 * caller that has it, so the round list can reuse this without repeating it.
 */
export function wheelMatchLabel(match: Match) {
	const teams = `${teamName(match.home)} v ${teamName(match.away)}`
	if (match.home.score == null || match.away.score == null) return teams
	const pens =
		match.home.penalties != null && match.away.penalties != null
			? ` (${match.home.penalties}–${match.away.penalties} pens)`
			: ''
	return `${teams} · ${match.home.score}–${match.away.score}${pens}`
}

/**
 * Walks the match tree from the final outward, laying every node on a ring and
 * splitting each parent's wedge between its two feeders.
 */
export function buildWheel(rounds: Round[]) {
	const nodes: WheelNode[] = []
	const links: WheelLink[] = []
	const layers = rounds.length
	const ringR = (depth: number) => (depth / layers) * OUTER_R
	const nodeR = (depth: number) => NODE_MIN + (depth - 1) * NODE_STEP

	// An empty or malformed catalog renders nothing rather than throwing on the
	// way to the hub.
	const final = rounds[layers - 1]?.matches[0]
	if (!final) return { nodes, links, champion: null }

	const champion = final.winner ? final[final.winner].team : null
	nodes.push({
		id: final.id,
		parentId: null,
		depth: 0,
		angle: HUB_ANGLE,
		x: CENTER,
		y: CENTER,
		r: HUB_R,
		team: champion,
		label: wheelMatchLabel(final),
		round: rounds[layers - 1].name,
	})

	// `roundIndex` is the round `match` belongs to; its two feeders live one round
	// out, or, past the first round, are the two teams that played it.
	const walk = (
		match: Match,
		roundIndex: number,
		index: number,
		parent: WheelNode,
		angle: number,
		wedge: number,
	) => {
		const depth = parent.depth + 1
		const radius = ringR(depth)
		const r = nodeR(depth)
		// The hub's two feeders sit opposite each other, so they get plain radial
		// lines; an arc between them would be a half circle.
		const offset = (wedge / 4) * (parent.depth === 0 ? 1 : SIBLING_GAP)
		const angles = [angle - offset, angle + offset]
		const sides = ['home', 'away'] as const

		const children = angles.map((childAngle, side) => {
			const { x, y } = polar(radius, childAngle)
			const feeder =
				roundIndex > 0
					? rounds[roundIndex - 1].matches[2 * index + side]
					: undefined
			const node: WheelNode = feeder
				? {
						id: feeder.id,
						parentId: parent.id,
						depth,
						angle: childAngle,
						x,
						y,
						r,
						team: feeder.winner ? feeder[feeder.winner].team : null,
						label: wheelMatchLabel(feeder),
						round: rounds[roundIndex - 1].name,
					}
				: {
						id: `${match.id}-${sides[side]}`,
						parentId: parent.id,
						depth,
						angle: childAngle,
						x,
						y,
						r,
						team: match[sides[side]].team,
						label: match[sides[side]].team?.name ?? 'TBD',
						round: null,
					}
			nodes.push(node)
			return { node, angle: childAngle, feeder }
		})

		if (parent.depth === 0) {
			for (const child of children) {
				links.push({
					id: `${parent.id}-${child.node.id}`,
					d: `M ${point(radius, child.angle)} L ${CENTER} ${CENTER}`,
					depth,
				})
			}
		} else {
			const midR = (ringR(parent.depth) + radius) / 2
			links.push({
				id: `${parent.id}-arc`,
				d: `M ${point(radius, angles[0])} L ${point(midR, angles[0])} A ${midR} ${midR} 0 0 1 ${point(midR, angles[1])} L ${point(radius, angles[1])}`,
				depth,
			})
			links.push({
				id: `${parent.id}-stem`,
				d: `M ${point(midR, angle)} L ${point(ringR(parent.depth), angle)}`,
				depth,
			})
		}

		for (const [side, child] of children.entries()) {
			if (child.feeder) {
				walk(
					child.feeder,
					roundIndex - 1,
					2 * index + side,
					child.node,
					child.angle,
					wedge / 2,
				)
			}
		}
	}

	walk(final, layers - 1, 0, nodes[0], HUB_ANGLE, 360)
	return { nodes, links, champion }
}

/** Match ids from the hub down to the champion's first-round win. */
export function championPath(rounds: Round[]) {
	const path = new Set<string>()
	let index = 0
	for (let r = rounds.length - 1; r >= 0; r--) {
		const match = rounds[r].matches[index]
		if (!match?.winner) return path
		path.add(match.id)
		if (r === 0) path.add(`${match.id}-${match.winner}`)
		index = 2 * index + (match.winner === 'home' ? 0 : 1)
	}
	return path
}
