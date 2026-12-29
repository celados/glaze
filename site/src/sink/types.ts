import type { Component } from 'solid-js'

import type { ToneId } from './tone'

/** A sink tile: one working surface built from UI SDK behaviors and Glaze components. */
export type Tile = {
	/** `<group>-<name>`, the upstream tile id (https://ui-sdk.dev/sink?only=<id>). */
	id: string
	title: string
	blurb?: string
	/** Cells the tile spans: `s` 1×1, `wide` 2×1, `tall` 1×2, `large` 2×2. */
	size?: 's' | 'wide' | 'tall' | 'large'
	/** The tile's ground: a Glaze theme of its own (`tone.ts`). Defaults to `white`. */
	tone?: ToneId
	/** UI SDK and Glaze names the tile is built from, shown under it. */
	uses: readonly string[]
	Demo: Component
}

/** One upstream tile file, one folder under `site/src/sink/` (`<group>/index.ts`); `tiles.ts` arranges them as upstream does. */
export type TileGroup = { group: string; tiles: readonly Tile[] }
