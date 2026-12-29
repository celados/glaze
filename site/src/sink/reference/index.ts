import type { TileGroup } from '../types'

import Formatting from './format'
import Storage from './storage'
import Radios from './switches'
import Volume from './volume'

export default {
	group: 'reference',
	tiles: [
		{
			id: 'reference-switches',
			title: 'Stay connected.',
			blurb: 'Switches that slide and submit.',
			uses: ['Switch'],
			Demo: Radios,
		},
		{
			id: 'reference-storage',
			title: 'Know your quota.',
			blurb: 'A meter, not a progress bar.',
			tone: 'butter',
			uses: ['Meter'],
			Demo: Storage,
		},
		{
			id: 'reference-volume',
			title: 'Turn it up.',
			blurb: 'Drag, click or use the arrows.',
			tone: 'ink',
			uses: ['Slider'],
			Demo: Volume,
		},
		{
			id: 'reference-format',
			title: 'One tab stop.',
			blurb: 'Two toggle groups inside a toolbar.',
			tone: 'paper',
			uses: ['Toolbar', 'ToggleGroup', 'Toggle'],
			Demo: Formatting,
		},
	],
} satisfies TileGroup
