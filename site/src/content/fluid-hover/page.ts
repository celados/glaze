import type { DocPageData } from '../types'

import Axes from './examples/axes'
import axes from './examples/axes.tsx?code'
import Cost from './examples/cost'
import cost from './examples/cost.tsx?code'
import Glide from './examples/glide'
import glide from './examples/glide.tsx?code'
import Nearest from './examples/nearest'
import nearest from './examples/nearest.tsx?code'
import Split from './examples/split'
import split from './examples/split.tsx?code'

const page: DocPageData = {
	intro: `Menu, Select, Combobox, Listbox, Command, Tabs, the sidebar and Glaze's
other lists glide already. This page is for a list you own: one call attaches
the same highlight to your rows.`,
	sections: [
		{
			title: 'Blink or glide',
			text: `Move the pointer down both lists. The left blinks off and on at every gap,
and each blink pulls your eye back to the list. The right glides once, and your
eye stays on the task.

The list is any positioned element (\`fluidHoverList()\`) whose rows carry an
index (\`fluidHoverItem(index)\`). \`attachFluidHover\` inserts one highlight
into it and moves it on a transform; \`motion()\` runs it as a \`ref\` and cleans
it up when the list goes.`,
			example: { Component: Glide, code: glide },
		},
		{
			title: 'Show the math',
			text: `By default the row under the pointer lights, and empty space puts the
highlight out. Pass \`nearest\` for 1 rule with no dead zones: the nearest dot
wins. Flip the switch and that is the whole algorithm. \`onActiveChange\` reports
the lit row.`,
			example: { Component: Nearest, code: nearest },
		},
		{
			title: '3 axes',
			text: `Menus, tabs and card grids all feel the same under the cursor. With
\`nearest\`, pass \`y\`, \`x\` or \`xy\` to say how near is measured: down the
list, across the strip, or to the closest card. Glaze's Tabs, Listbox and
CardGroup already glide on theirs.`,
			example: {
				Component: Axes,
				code: axes,
				stage: { padding: 'responsive' },
			},
		},
		{
			title: 'When to split a list',
			text: `Split at the divider. Rows that are alternatives to each other share 1
list, children included, and the highlight never crosses into the next one.
Disabled rows are skipped.`,
			example: { Component: Split, code: split, stage: { padding: 'none' } },
		},
		{
			title: 'What it costs',
			text: '1 element, 1 transform, 1 loop per move. 200 rows below: hover and watch the meter.',
			example: { Component: Cost, code: cost },
		},
		{
			title: 'Use when, skip when',
			text: `Use it when everything in the list can be clicked (a menu, a list, tabs, a
grid of links), the items sit close together, and they stay where they are
while you look at them.

Skip it when a wrong click would hurt, when only some of the items can be
clicked, when there is a lot of empty space around them, or when rows change
place as you scroll. A list that skips the glide gives each row a plain
\`colors.hover\` fill on \`motion.colorFade\`.`,
		},
		{
			title: 'Reduced motion',
			text: `The highlight respects the OS setting on its own. Turn on reduced motion and
the travel drops out: the highlight still fades in on the row under the pointer,
it just stops sliding between rows.`,
		},
	],
	design: `- One highlight per list: a single absolutely positioned \`colors.hover\` element inserted into the list, travelling on a transform on the \`fast\` tier, so per-frame work stays on the compositor. Its size changes only when the target row's does.
- Rows sharing one list sit 2px apart, so a lit row and a selected neighbour read as two shapes. Within that seam the lit row holds and a click there lands on it.
- Each fresh pointer entry fades the highlight in on the row it lands on instead of sliding over from wherever it was last.
- A selected row takes no part in hover: the highlight never starts on it or slides back into it, and the selected fill stays at full opacity while another row is lit.
- What is lit is what a click hits: a click in a gap goes to the lit row's own \`click()\`. Clicks inside a row, on controls between rows and on disabled rows are left alone; \`gapClick: false\` turns it off and \`{ maxDistance }\` caps it.
- Focus inside a row lights it; a disabled row (\`disabled\`, \`data-disabled\`, \`aria-disabled="true"\`) is never lit and lights nothing.
- Only click targets register. Hover applies to mouse pointers only, so touch never leaves a row lit.
- The highlight is placed from layout offsets, which round to whole pixels: keep the layout above the rows on whole pixels, or the highlight sits a fraction off every row.`,
	api: [
		{
			name: 'attachFluidHover(container, options)',
			description:
				'`@celados/glaze/motion/fluid-hover`. Attaches the highlight to `container`; returns the cleanup. Run it as a `ref` with `motion()` (`@celados/glaze/motion`). Options are read at attach: pass `motion(attach, track)` to attach again when one changes.',
			props: [
				{
					name: 'highlight',
					type: '{ class, style }',
					description:
						"The highlight's look: `fluidHoverHighlight()`, composed with your own styles.",
				},
				{
					name: 'nearest',
					type: 'boolean',
					default: 'false',
					description:
						'Light the row nearest the pointer anywhere in the container. Off, only the row under the pointer lights and empty space puts the highlight out.',
				},
				{
					name: 'axis',
					type: "'y' | 'x' | 'xy'",
					default: "'y'",
					description:
						'With `nearest`, how near is measured: lists, strips, grids.',
				},
				{
					name: 'gapClick',
					type: 'boolean | { maxDistance?: number }',
					default: 'true',
					description:
						'Route a click in a gap to the lit row. Without `nearest`, only the seam next to the lit row routes.',
				},
				{
					name: 'isItemDisabled',
					type: '(element: HTMLElement) => boolean',
					description:
						'A row that cannot take a click, beyond the ones already marked disabled.',
				},
				{
					name: 'isItemBarrier',
					type: '(element: HTMLElement) => boolean',
					description:
						'A row the highlight never travels across (a selected tab): a move past it fades in fresh.',
				},
				{
					name: 'rows',
					type: 'string',
					description:
						'Rows by selector, for a list another layer renders: matches are numbered in document order, and renumbered as they come and go.',
				},
				{
					name: 'follow',
					type: 'string',
					description:
						"A row attribute that lights the row while present (`'data-highlighted'`), so the keyboard and the pointer move one highlight.",
				},
				{
					name: 'onActiveChange',
					type: '(index: number | null) => void',
					description: "The lit row's index, or null.",
				},
			],
		},
		{
			name: 'stylex/fluid-hover',
			description:
				'`@celados/glaze/stylex/fluid-hover`. Each takes extra StyleX styles, composed last.',
			props: [
				{
					name: 'fluidHoverList(...styles)',
					type: '{ class, style }',
					description: 'The positioned list the highlight is drawn in.',
				},
				{
					name: 'fluidHoverItem(index, ...styles)',
					type: '{ class, style, data-fluid-hover-index }',
					description:
						'One row: registers it under `index` and lifts it above the highlight. The lit row gets `data-fluid-hover-active`.',
				},
				{
					name: 'fluidHoverIndex(index)',
					type: '{ data-fluid-hover-index }',
					description:
						'Only the registration, for a row whose own class already positions it (a `table()` row).',
				},
				{
					name: 'fluidHoverHighlight(...styles)',
					type: '{ class, style }',
					description:
						"The highlight's fill and radius (`colors.hover`, `shape.item`).",
				},
			],
		},
	],
}

export default page
