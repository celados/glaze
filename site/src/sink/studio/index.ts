import type { TileGroup } from '../types'

import StickyChat from './chat'
import EmojiPicker from './emoji'
import FilmStrip from './film'
import SightMap from './map'
import NoteHistory from './notes'
import SlideGroup from './slide'
import BrewTimer from './timer'
import EmptyTrash from './trash'
import WeekSpans from './week'

export default {
	group: 'studio',
	tiles: [
		{
			id: 'studio-map',
			title: 'Fit the whole city.',
			blurb: 'Zoom to fit all, or just your picks.',
			size: 'large',
			uses: ['definePrimitive', 'createViewport', 'css', 'live', 'button'],
			Demo: SightMap,
		},
		{
			id: 'studio-notes',
			title: 'Take it back.',
			blurb: 'Typing undoes in runs, not letters.',
			tone: 'paper',
			uses: [
				'definePrimitive',
				'createUndoStack',
				'matchesShortcut',
				'useShortcutHint',
				'button',
				'kbd',
			],
			Demo: NoteHistory,
		},
		{
			id: 'studio-trash',
			title: 'Press twice.',
			blurb: 'It arms first, then disarms itself.',
			uses: ['definePrimitive', 'createChange', 'button'],
			Demo: EmptyTrash,
		},
		{
			id: 'studio-timer',
			title: 'Run it from outside.',
			blurb: 'Buttons drive it through a controller.',
			tone: 'ink',
			uses: ['definePrimitive', 'createChange', 'createController', 'button'],
			Demo: BrewTimer,
		},
		{
			id: 'studio-week',
			title: 'Block out the week.',
			blurb: 'Draw, move and stretch across days.',
			size: 'wide',
			tone: 'paper',
			uses: [
				'definePrimitive',
				'createChange',
				'createSpans',
				'css',
				'stackSpans',
			],
			Demo: WeekSpans,
		},
		{
			id: 'studio-chat',
			title: 'Follow the thread.',
			blurb: 'Scroll up and new replies wait.',
			size: 'tall',
			tone: 'sky',
			uses: [
				'definePrimitive',
				'createStickToBottom',
				'css',
				'Avatar',
				'button',
				'input',
			],
			Demo: StickyChat,
		},
		{
			id: 'studio-emoji',
			title: 'React in a word.',
			blurb: 'Fuzzy search, then arrows through the grid.',
			tone: 'butter',
			uses: ['definePrimitive', 'announce', 'createGridFocus', 'fuzzyScore'],
			Demo: EmojiPicker,
		},
		{
			id: 'studio-film',
			title: 'A year on one strip.',
			blurb: 'Only the frames in view exist.',
			size: 'wide',
			uses: ['definePrimitive', 'createVirtualizer', 'css', 'button'],
			Demo: FilmStrip,
		},
		{
			id: 'studio-slide',
			title: 'Move them together.',
			blurb: 'Shift-click to group, then drag one.',
			tone: 'blueprint',
			uses: [
				'definePrimitive',
				'createChange',
				'createMove',
				'createRovingFocus',
				'css',
				'live',
				'spatialMove',
			],
			Demo: SlideGroup,
		},
	],
} satisfies TileGroup
