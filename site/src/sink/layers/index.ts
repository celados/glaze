import type { TileGroup } from '../types'

import Note from './discard'
import Player from './player'
import Receipts from './receipt'
import Split from './split'
import Stack from './stack'
import Theme from './theme'

export default {
	group: 'layers',
	tiles: [
		{
			id: 'overlays-theme',
			title: 'Light, dark or system.',
			blurb: 'Themes its preview, and remembers after a reload.',
			size: 'large',
			tone: 'paper',
			uses: [
				'Preferences',
				'SegmentedControl',
				'createColorScheme',
				'createLocalStorage',
				'createPreference',
				'usePreference',
			],
			Demo: Theme,
		},
		{
			id: 'overlays-split',
			title: 'The split remembers.',
			blurb: 'Drag it, reload, and it stays put.',
			uses: ['Resizable', 'createResizableController', 'resizableStorageKey'],
			Demo: Split,
		},
		{
			id: 'overlays-player',
			title: 'Plays under a modal.',
			blurb: 'The player stays live above the dialog.',
			tone: 'ink',
			uses: ['Dialog', 'bindPersistentLayer', 'supportsTopLayer'],
			Demo: Player,
		},
		{
			id: 'overlays-discard',
			title: 'Discard changes?',
			blurb: 'Escape asks first. Save and Cancel don’t.',
			tone: 'butter',
			uses: [
				'definePrimitive',
				'createPopup',
				'isDismissal',
				'popoverPreset',
				'popupArrow',
				'popupClose',
				'popupContent',
				'popupDescription',
				'popupState',
				'popupTitle',
				'popupTrigger',
			],
			Demo: Note,
		},
		{
			id: 'overlays-receipt',
			title: 'Expand the receipt.',
			blurb: 'Each panel animates to its own height.',
			size: 'tall',
			uses: ['definePrimitive', 'bindPanel', 'hiddenAttrs', 'openAttrs'],
			Demo: Receipts,
		},
		{
			id: 'overlays-stack',
			title: 'Escape closes the top.',
			blurb: 'Stacked layers close from the top down.',
			size: 'wide',
			tone: 'sky',
			uses: [
				'AlertDialog',
				'Menu',
				'Popover',
				'createConfirm',
				'createOverlays',
				'useShortcut',
				'useShortcutHint',
			],
			Demo: Stack,
		},
	],
} satisfies TileGroup
