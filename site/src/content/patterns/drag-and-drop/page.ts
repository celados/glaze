import source0 from '~/patterns/blocks/drag-and-drop?pattern'

import type { DocPageData } from '../../types'

import Board from './examples/board'
import boardCode from './examples/board.tsx?code'
import List from './examples/list'
import listCode from './examples/list.tsx?code'
import Tree from './examples/tree'
import treeCode from './examples/tree.tsx?code'
import Visuals from './examples/visuals'
import visualsCode from './examples/visuals.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'List',
			text: `A task list on UI SDK's \`createReorder\`, dragged by a handle: the handle takes the press and the keys (Space picks the row up, the arrows move it, Space drops it, Escape puts it back). With \`preview\` a copy of the row follows the pointer while the row itself, dimmed by \`dragSource({ dragging })\`, shows where it lands; the others make room. Each row's "…" menu offers the same moves through \`reorder.move\`, and a moved row flashes with \`flashMoved\`.`,
			example: { Component: List, code: listCode },
		},
		{
			title: 'Board',
			text: `Cards move within and between columns on \`createTransfer\`: the whole card drags, and Space on a focused card picks it up for Up and Down within its column and Left and Right across columns. A column holding a card from elsewhere takes the \`dropTarget({ state: 'over' })\` tint. The columns reorder by their header on a second behavior, a horizontal \`createReorder\`, and both "…" menus move without a drag.`,
			example: { Component: Board, code: boardCode },
		},
		{
			title: 'Tree',
			text: `\`createTreeReorder\` keeps the rows flat, in reading order with their depth: a row moves with everything under it, up and down between the others and sideways to change its level; a closed item's rows stay in the data and out of the render. Drafts take no children: the row a move would land under is outlined with \`dropOutline\`, in the warning tone when it is a draft, and \`set\` refuses that drop. Right and Left open and close a parent; the "…" menu moves, indents and outdents through \`tree.move\`.`,
			example: { Component: Tree, code: treeCode },
		},
		{
			title: 'Visual states',
			text: `Every style of \`@celados/glaze/stylex/dnd\` at rest: indicator edges, gaps and terminals, the make-child and blocked outlines, drop targets, the dimmed source, handles and previews. The indicator lines and outlines are for drags of your own on \`bindDrag\`; reorder and transfer move the item itself.`,
			example: { Component: Visuals, code: visualsCode },
		},
	],
	source: source0,
}

export default page
