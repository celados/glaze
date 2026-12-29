import type { TileGroup } from '../types'

import GuestStepper from './guests'
import HoldToDelete from './hold'
import MentionPreviews from './mentions'
import MapSheet from './sheet'
import AlarmWheels from './wheel'

export default {
	group: 'gestures',
	tiles: [
		{
			id: 'motion-hold',
			title: 'Hold to delete.',
			blurb: 'Let go early and nothing happens.',
			tone: 'paper',
			uses: ['bindHold', 'button'],
			Demo: HoldToDelete,
		},
		{
			id: 'motion-sheet',
			title: 'Pull the sheet up.',
			blurb: 'Three resting heights; a flick can skip one.',
			size: 'tall',
			tone: 'sky',
			uses: [
				'bindDrag',
				'clamp',
				'createVelocityTracker',
				'projectDistance',
				'rubberBand',
				'sheetPhysics',
				'solveSpring',
			],
			Demo: MapSheet,
		},
		{
			id: 'motion-guests',
			title: 'Add guests quickly.',
			blurb: 'Hold a button and the count speeds up.',
			tone: 'butter',
			uses: ['bindRepeat', 'clamp'],
			Demo: GuestStepper,
		},
		{
			id: 'motion-wheel',
			title: 'Spin to the hour.',
			blurb: 'Flick a wheel, or use the arrow keys.',
			tone: 'ink',
			uses: ['Listbox', 'bindScrollPicker'],
			Demo: AlarmWheels,
		},
		{
			id: 'motion-mentions',
			title: 'Tap opens, hover previews.',
			blurb: 'Mentions adapt to a mouse, a finger or the keys.',
			size: 'wide',
			uses: [
				'clamp',
				'createPointerKind',
				'isFocusFromKeyboard',
				'sourceOf',
				'usePreference',
			],
			Demo: MentionPreviews,
		},
	],
} satisfies TileGroup
