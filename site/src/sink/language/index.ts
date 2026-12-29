import type { TileGroup } from '../types'

import Announce from './announce'
import CitySearch from './city-search'
import Departure from './departure'
import Keyboard from './keyboard'
import CityMap from './map'
import Nights from './nights'
import NumberFormats from './number-format'
import ParseDate from './parse-date'
import Phrasebook from './phrasebook'
import Rating from './rating'
import SchemeScope from './scheme'
import Seats from './seats'
import Sheet from './sheet'
import Shortcuts from './shortcuts'
import Stay from './stay'
import Stops from './stops'
import Typeahead from './typeahead'
import Weeks from './weeks'
import Words from './words'

export default {
	group: 'language',
	tiles: [
		{
			id: 'language-city-search',
			title: 'Find any city.',
			blurb: 'Ranked as you type, matches marked, accents ignored.',
			size: 'large',
			uses: [
				'SegmentedControl',
				'fuzzyScore',
				'matchRanges',
				'matchSegments',
				'userLocale',
			],
			Demo: CitySearch,
		},
		{
			id: 'language-typeahead',
			title: 'Type to jump.',
			blurb: 'Letters find the currency.',
			tone: 'paper',
			uses: [
				'createRovingFocus',
				'createTypeahead',
				'isTypeaheadKey',
				'labelOf',
				'kbd',
			],
			Demo: Typeahead,
		},
		{
			id: 'language-number-format',
			title: 'Pick a format.',
			blurb: 'Arrows move, Tab leaves the group.',
			uses: ['createRovingFocus', 'formatNumber'],
			Demo: NumberFormats,
		},
		{
			id: 'language-seats',
			title: 'Choose a seat.',
			blurb: 'A keyboard grid that skips taken seats.',
			size: 'tall',
			tone: 'blueprint',
			uses: ['createGridFocus', 'kbd'],
			Demo: Seats,
		},
		{
			id: 'language-sheet',
			title: 'Copy a block.',
			blurb: 'Shift-select cells, paste back as rows.',
			size: 'wide',
			uses: [
				'cellsToText',
				'createCellRange',
				'createGridFocus',
				'formatNumber',
				'textToCells',
				'button',
			],
			Demo: Sheet,
		},
		{
			id: 'language-stay',
			title: 'Book the stay.',
			blurb: 'A two-month range with a live night count.',
			size: 'wide',
			tone: 'sky',
			uses: ['Calendar', 'daysBetween', 'formatDateRange'],
			Demo: Stay,
		},
		{
			id: 'language-departure',
			title: 'Type or pick.',
			blurb: 'Swiss date order, calendar on demand.',
			uses: ['DatePicker', 'Field', 'datePattern'],
			Demo: Departure,
		},
		{
			id: 'language-parse-date',
			title: 'Same digits, new date.',
			blurb: 'Each locale reads its own order.',
			tone: 'paper',
			uses: [
				'Field',
				'SegmentedControl',
				'datePattern',
				'formatDate',
				'parseDate',
			],
			Demo: ParseDate,
		},
		{
			id: 'language-weeks',
			title: 'Weeks start elsewhere.',
			blurb: 'One month, three local grids.',
			tone: 'sage',
			uses: [
				'SegmentedControl',
				'firstDayOfWeek',
				'monthGrid',
				'monthNames',
				'numberFormatter',
				'weekdayNames',
			],
			Demo: Weeks,
		},
		{
			id: 'language-nights',
			title: 'Count the days.',
			blurb: 'A stepper primitive doing date math.',
			tone: 'signal',
			uses: ['addDays', 'createChange', 'formatDate'],
			Demo: Nights,
		},
		{
			id: 'language-rating',
			title: 'Rate the ryokan.',
			blurb: 'Stars built from scratch.',
			tone: 'butter',
			uses: ['createChange', 'createPreview', 'createRovingFocus'],
			Demo: Rating,
		},
		{
			id: 'language-map',
			title: 'Arrows follow the map.',
			blurb: 'The nearest city that way wins.',
			tone: 'paper',
			uses: ['nearestInDirection', 'kbd'],
			Demo: CityMap,
		},
		{
			id: 'language-keyboard',
			title: 'Keys by position.',
			blurb: 'Up from B lands where it looks.',
			tone: 'ink',
			uses: ['createRovingFocus', 'spatialMove', 'kbd'],
			Demo: Keyboard,
		},
		{
			id: 'language-stops',
			title: 'Delete, stay put.',
			blurb: 'Focus lands on the next stop.',
			uses: ['createFocusRecovery', 'createRovingFocus', 'button'],
			Demo: Stops,
		},
		{
			id: 'language-words',
			title: 'Focus follows.',
			blurb: 'Move a word, keep your place.',
			tone: 'paper',
			uses: ['keepFocus', 'kbd'],
			Demo: Words,
		},
		{
			id: 'language-shortcuts',
			title: 'Shortcuts per platform.',
			blurb: '⌘ on a Mac, Ctrl elsewhere.',
			uses: [
				'SegmentedControl',
				'ariaKeyshortcuts',
				'formatShortcut',
				'matchesShortcut',
				'useShortcutHint',
				'kbd',
			],
			Demo: Shortcuts,
		},
		{
			id: 'language-announce',
			title: 'Heard, not seen.',
			blurb: 'What a screen reader is told.',
			tone: 'ink',
			uses: ['animateIn', 'animateOut', 'announce', 'formatNumber', 'button'],
			Demo: Announce,
		},
		{
			id: 'language-phrasebook',
			title: 'Read right to left.',
			blurb: "Arrows follow each language's direction.",
			tone: 'paper',
			uses: ['formatNumber', 'isRTL', 'pageLocale', 'toLocale', 'button'],
			Demo: Phrasebook,
		},
		{
			id: 'language-scheme',
			title: 'Light, dark or auto.',
			blurb: "One tile's scheme, remembered here.",
			uses: ['createChange', 'createRovingFocus'],
			Demo: SchemeScope,
		},
	],
} satisfies TileGroup
