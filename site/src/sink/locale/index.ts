import type { TileGroup } from '../types'

import AgentFill from './agent'
import Amount from './amount'
import Hours from './hours'
import Price from './price'
import Ranges from './ranges'
import Recipients from './recipients'

export default {
	group: 'locale',
	tiles: [
		{
			id: 'language-amount',
			title: 'Type 1.234,5 in German.',
			blurb: 'Each locale reads its own separators.',
			uses: [
				'SegmentedControl',
				'Field',
				'formatNumber',
				'formatNumberToParts',
				'isPartialNumber',
				'parseNumber',
			],
			Demo: Amount,
		},
		{
			id: 'language-price',
			title: 'Big dollars, small cents.',
			blurb: 'A price styled from its parts.',
			tone: 'butter',
			uses: [
				'SegmentedControl',
				'formatNumber',
				'formatNumberRange',
				'formatNumberToParts',
			],
			Demo: Price,
		},
		{
			id: 'language-hours',
			title: 'Snap to a quarter.',
			blurb: 'A dial on the step grid, by drag or arrows.',
			tone: 'ink',
			uses: [
				'decimalsOf',
				'fractionOf',
				'isRTL',
				'roundTo',
				'scrubTo',
				'stepBy',
				'stepFromKey',
				'valueAt',
				'wrap',
			],
			Demo: Hours,
		},
		{
			id: 'language-ranges',
			title: 'This week, next month.',
			blurb: "Quick ranges that start where the locale's week does.",
			size: 'tall',
			tone: 'sage',
			uses: [
				'SegmentedControl',
				'Toggle',
				'addDays',
				'addMonths',
				'addYears',
				'clampDate',
				'daysBetween',
				'endOfMonth',
				'endOfWeek',
				'firstDayOfWeek',
				'formatDate',
				'formatDateRange',
				'isSameMonth',
				'monthGrid',
				'startOfMonth',
				'startOfWeek',
				'todayDate',
				'weekdayNames',
			],
			Demo: Ranges,
		},
		{
			id: 'language-recipients',
			title: 'Paste a list of emails.',
			blurb: 'A codec turns pasted text into tokens.',
			size: 'wide',
			tone: 'sky',
			uses: ['TokenInput', 'createTokenInputController', 'fromText', 'toText'],
			Demo: Recipients,
		},
		{
			id: 'language-agent',
			title: 'Let the agent fill it.',
			blurb: 'A scripted agent reads the form and acts through its api.',
			size: 'large',
			uses: [
				'Button',
				'Field',
				'Input',
				'Radio',
				'Select',
				'Switch',
				'createAgent',
				'elementOf',
			],
			Demo: AgentFill,
		},
	],
} satisfies TileGroup
