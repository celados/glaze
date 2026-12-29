import type { TileGroup } from '../types'

import Board from './board'
import FlowCanvas from './canvas'
import ColorPad from './color'
import DropOnDate from './dates'
import DayCalendar from './day'
import Artboard from './frame'
import PinLasso from './lasso'
import SortableLayers from './layers'
import Outline from './outline'
import SwatchGrid from './palette'
import PullToRefresh from './pull'
import RadialMenu from './radial'
import SplitPanes from './split'
import Stickies from './stickies'
import SwipeRows from './swipe'
import TagDrop from './tags'
import ThemePreview from './theme'
import ThrowCard from './throw'
import Timeline from './timeline'

export default {
	group: 'motion',
	tiles: [
		{
			id: 'motion-canvas',
			title: 'Wire the flow.',
			blurb: 'Pan, zoom, move nodes, connect ports.',
			size: 'large',
			tone: 'blueprint',
			uses: [
				'createViewport',
				'createMove',
				'createConnect',
				'createChange',
				'live',
				'css',
			],
			Demo: FlowCanvas,
		},
		{
			id: 'motion-layers',
			title: 'Rank the layers.',
			blurb: 'Drag a row, or pick it up with Space.',
			uses: ['createReorder', 'createRovingFocus', 'createChange'],
			Demo: SortableLayers,
		},
		{
			id: 'motion-throw',
			title: 'Throw it.',
			blurb: 'Flick to skip, or let it spring back.',
			tone: 'signal',
			uses: [
				'bindDrag',
				'createVelocityTracker',
				'projectDistance',
				'solveSpring',
				'clamp',
			],
			Demo: ThrowCard,
		},
		{
			id: 'motion-board',
			title: 'Plan the week.',
			blurb: 'Drag cards across columns, or use the arrows.',
			size: 'wide',
			tone: 'paper',
			uses: ['createTransfer', 'createChange'],
			Demo: Board,
		},
		{
			id: 'motion-stickies',
			title: 'Stick it anywhere.',
			blurb: 'Drag notes, or nudge with Alt and arrows.',
			tone: 'butter',
			uses: ['createMove', 'createChange', 'live', 'css'],
			Demo: Stickies,
		},
		{
			id: 'motion-day',
			title: 'Stack the day.',
			blurb: 'Overlapping events share the width.',
			size: 'tall',
			tone: 'sky',
			uses: ['definePrimitive', 'createSpans', 'stackSpans', 'createChange'],
			Demo: DayCalendar,
		},
		{
			id: 'motion-palette',
			title: 'Move a handful.',
			blurb: 'Select a few swatches, then drag one.',
			tone: 'paper',
			uses: [
				'createReorder',
				'createSelection',
				'createRovingFocus',
				'createChange',
				'css',
			],
			Demo: SwatchGrid,
		},
		{
			id: 'motion-frame',
			title: 'Size the frame.',
			blurb: 'Eight handles, plus the arrow keys.',
			tone: 'blueprint',
			uses: ['createResize', 'createChange', 'css'],
			Demo: Artboard,
		},
		{
			id: 'motion-swipe',
			title: 'Swipe it away.',
			blurb: 'Archive and delete wait behind each row.',
			uses: ['createSwipeActions', 'createChange', 'live', 'css', 'button'],
			Demo: SwipeRows,
		},
		{
			id: 'motion-color',
			title: 'Pick a shade.',
			blurb: 'Saturation across, brightness up.',
			tone: 'ink',
			uses: ['createArea', 'createChange', 'css'],
			Demo: ColorPad,
		},
		{
			id: 'motion-timeline',
			title: 'Book the studio.',
			blurb: 'Draw, move and stretch bookings.',
			size: 'wide',
			uses: ['createSpans', 'isSpanFree', 'createChange', 'button'],
			Demo: Timeline,
		},
		{
			id: 'motion-outline',
			title: 'Nest a layer.',
			blurb: 'Drag sideways to change its depth.',
			uses: ['createTreeReorder', 'createRovingFocus', 'createChange', 'css'],
			Demo: Outline,
		},
		{
			id: 'motion-tags',
			title: 'Tag the card.',
			blurb: 'Drop a label onto the task.',
			uses: ['bindDrag', 'bindDragPreview', 'dragThreshold'],
			Demo: TagDrop,
		},
		{
			id: 'motion-theme',
			title: 'Try before choosing.',
			blurb: 'Hover a color to preview it.',
			tone: 'paper',
			uses: ['createPreview', 'createRovingFocus', 'createChange', 'css'],
			Demo: ThemePreview,
		},
		{
			id: 'motion-lasso',
			title: 'Lasso the pins.',
			blurb: 'Drag a box, or Shift-click to add.',
			uses: ['createLasso', 'createSelection', 'createChange', 'live', 'css'],
			Demo: PinLasso,
		},
		{
			id: 'motion-dates',
			title: 'Drop on a date.',
			blurb: 'Hold near the edge to scroll.',
			tone: 'paper',
			uses: ['bindDrag', 'bindDragPreview', 'createAutoScroll'],
			Demo: DropOnDate,
		},
		{
			id: 'motion-pull',
			title: 'Pull to refresh.',
			blurb: 'The list resists the farther you pull.',
			uses: ['bindDrag', 'rubberBand', 'solveSpring'],
			Demo: PullToRefresh,
		},
		{
			id: 'motion-radial',
			title: 'Pick by direction.',
			blurb: 'Press the pin, swipe toward an action.',
			tone: 'sage',
			uses: ['bindDrag', 'sectorOf'],
			Demo: RadialMenu,
		},
		{
			id: 'motion-split',
			title: 'Split the workspace.',
			blurb: 'Drag the dividers between panels.',
			tone: 'paper',
			uses: ['Resizable'],
			Demo: SplitPanes,
		},
	],
} satisfies TileGroup
