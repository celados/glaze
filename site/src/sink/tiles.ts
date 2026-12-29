import type { Tile, TileGroup } from './types'

// One folder per upstream tile file (`<group>/index.ts`), collected by name.
const files = new Map(
	Object.values(
		import.meta.glob<{ default: TileGroup }>('./*/index.ts', { eager: true }),
	).map((m) => [m.default.group, m.default.tiles] as const),
)
const file = (name: string) => files.get(name) ?? []

// Upstream's sections (apps/docs/app/sink/bento/registry.ts): some files share one.
const sections: readonly (readonly Tile[])[] = [
	file('reference'),
	[...file('forms'), ...file('pickers')],
	[...file('overlays'), ...file('layers')],
	[...file('collections'), ...file('records')],
	[...file('motion'), ...file('gestures')],
	[...file('language'), ...file('locale')],
	file('drag'),
	file('studio'),
]

// One tile from each section in turn, so neighbors come from different areas.
function interleave(lists: readonly (readonly Tile[])[]) {
	const out: Tile[] = []
	for (let i = 0; lists.some((list) => i < list.length); i++)
		for (const list of lists) if (list[i]) out.push(list[i])
	return out
}

// The most striking tiles open the page, above the fold, in this order.
const featured = [
	'forms-alerts',
	'overlays-region',
	'collections-book-contents',
	'language-sheet',
]
const rank = (tile: Tile) => {
	const index = featured.indexOf(tile.id)
	return index === -1 ? featured.length : index
}

/** Every tile, in upstream's order: featured first, then the sections interleaved. */
export const tiles: readonly Tile[] = interleave(sections).sort(
	(a, b) => rank(a) - rank(b),
)
