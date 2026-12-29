import type { Meta } from 'storybook-solidjs-vite'

import {
	FluidHoverAxes,
	FluidHoverDisabled,
	FluidHoverList,
	FluidHoverTable,
} from '../previews/fluid-hover-preview'
import { previewStory } from '../previews/preview-story'

// `fluidHover()` is the public form of the highlight Glaze's own lists glide
// (skills/glaze/references/system.md#hover-in-lists): a `ref` on an app-owned
// list plus the `fluidHoverItem(index)` style function on its rows.
const meta = { title: 'Components/Fluid Hover' } satisfies Meta

export default meta

/**
 * A custom list: one highlight glides to the row under the pointer and follows
 * Tab focus; empty space puts it out, and a click in a gap lands nowhere.
 */
export const List = previewStory(() => <FluidHoverList />)

/** Rows 14px apart: the gaps light nothing and take no click. */
export const WideGaps = previewStory(() => <FluidHoverList gap="wide" />)

/**
 * `nearest: true`: the row nearest the pointer lights wherever it is, and a
 * click in a gap goes to the lit row.
 */
export const NearestGaps = previewStory(() => (
	<FluidHoverList gap="wide" nearest />
))

/** A disabled row is never lit and lights no neighbour. */
export const DisabledRow = previewStory(() => <FluidHoverDisabled />)

/** With `nearest`, `axis: 'x'` for a strip, `axis: 'xy'` for a grid. */
export const Axes = previewStory(() => <FluidHoverAxes />)

/**
 * A table composed from `table()` parts with `fluidHoverIndex(index)` on body
 * rows.
 */
export const Table = previewStory(() => <FluidHoverTable />)
