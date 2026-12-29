import type { Meta } from 'storybook-solidjs-vite'

import { zhCNLabels } from '../../../patterns/blocks/data-table'
import { previewStory } from '../../previews/preview-story'
import { LiveTables, TasksTable, TeamTable } from './data-table-demo'

const meta = { title: 'Patterns/Blocks/Data Table' } satisfies Meta

export default meta

/** Select people and press ⌘K to act on them; a row's ⋯ has its own menu. */
export const Default = previewStory(() => <TeamTable />)

/** Three people already selected: the merged fill and the floating bar. */
export const Selected = previewStory(() => (
	<TeamTable selected={['2', '3', '5']} />
))

/** Sorted by name, from the header's menu. */
export const Sorted = previewStory(() => <TeamTable sorted />)

/** A search that matches nothing: the body holds its height and offers to clear it. */
export const Empty = previewStory(() => <TeamTable search="zzz" />)

/** `data` returns `undefined` while it loads: skeleton rows, no count, search and columns wait. */
export const Loading = previewStory(() => <TeamTable loading />)

/**
 * A narrow column: the boxes and names stay on the left, the row menus on the
 * right, with a hairline at each frozen edge while rows pass under. Drag a
 * header's edge to resize it.
 */
export const FrozenColumns = previewStory(() => (
	<TeamTable narrow resizeColumns />
))

/** A short scroll box: the rows scroll under a sticky header. */
export const StickyHeader = previewStory(() => (
	<TeamTable pageSize={12} maxHeight={260} />
))

/**
 * Rows from the keyboard: Tab into the rows, ↑ / ↓ to move (Shift extends the
 * selection), X or Space selects, Enter opens, PageDown turns the page.
 */
export const Keyboard = previewStory(() => <TeamTable openable />)

/**
 * Cells edited in place: text, a select, a number and a checkbox. Click a cell
 * or press Enter on a row; Enter writes, Escape puts the value back, ⌘Z and
 * ⇧⌘Z in the table undo and redo.
 */
export const Editable = previewStory(() => <TasksTable />)

/** Every word from `labels`: here `zhCNLabels`, with three rows selected. */
export const ChineseLabels = previewStory(() => (
	<TeamTable labels={zhCNLabels} selected={['2', '3', '5']} />
))

/**
 * A live query: every second the rows come back as new objects. An open row
 * menu and a focused editor stay put; Ada's last active day updates in place.
 */
export const LiveUpdates = previewStory(() => <LiveTables />)
