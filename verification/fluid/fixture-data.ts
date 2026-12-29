// Shared scenario data of the Fluid fixture: the Storybook stories import it. (It
// was once also shared with the React fixture and the FF reference app, both
// now removed.) Keep it framework-free.

export type FluidShape = 'rounded' | 'pill'
export type FluidSize = 'default' | 'compact'
export type FluidTheme = 'light' | 'dark'

export type FixtureParams = {
	shape: FluidShape
	size: FluidSize
	/** Scenario variant within a case (dropdown: single/multi). */
	mode: string
}

export function fixtureParams(search: string): FixtureParams {
	const params = new URLSearchParams(search)
	return {
		shape: params.get('shape') === 'pill' ? 'pill' : 'rounded',
		size: params.get('size') === 'compact' ? 'compact' : 'default',
		mode: params.get('mode') ?? 'default',
	}
}

/**
 * Lucide outline glyphs written out as SVG children, so both sides render the
 * same markup: stroke attributes stay on the `<svg>` (not on an inner `<g>`)
 * and therefore follow CSS `stroke-width` transitions.
 */
export type IconShape =
	| { tag: 'path'; d: string }
	| {
			tag: 'rect'
			x: number
			y: number
			width: number
			height: number
			rx: number
	  }
	| { tag: 'circle'; cx: number; cy: number; r: number }

export const fixtureIcons = {
	plus: [
		{ tag: 'path', d: 'M5 12h14' },
		{ tag: 'path', d: 'M12 5v14' },
	],
	arrowRight: [
		{ tag: 'path', d: 'M5 12h14' },
		{ tag: 'path', d: 'm12 5 7 7-7 7' },
	],
	chevronDown: [{ tag: 'path', d: 'm6 9 6 6 6-6' }],
	chevronRight: [{ tag: 'path', d: 'm9 18 6-6-6-6' }],
	copy: [
		{ tag: 'rect', x: 8, y: 8, width: 14, height: 14, rx: 2 },
		{
			tag: 'path',
			d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2',
		},
	],
	pencil: [
		{
			tag: 'path',
			d: 'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
		},
		{ tag: 'path', d: 'm15 5 4 4' },
	],
	link: [
		{
			tag: 'path',
			d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
		},
		{
			tag: 'path',
			d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
		},
	],
	settings: [
		{
			tag: 'path',
			d: 'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915',
		},
		{ tag: 'circle', cx: 12, cy: 12, r: 3 },
	],
	search: [
		{ tag: 'path', d: 'm21 21-4.34-4.34' },
		{ tag: 'circle', cx: 11, cy: 11, r: 8 },
	],
	house: [
		{ tag: 'path', d: 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8' },
		{
			tag: 'path',
			d: 'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
		},
	],
	calendar: [
		{ tag: 'path', d: 'M8 2v4' },
		{ tag: 'path', d: 'M16 2v4' },
		{ tag: 'rect', x: 3, y: 4, width: 18, height: 18, rx: 2 },
		{ tag: 'path', d: 'M3 10h18' },
	],
	moon: [
		{
			tag: 'path',
			d: 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401',
		},
	],
} satisfies Record<string, IconShape[]>

export type FixtureIconName = keyof typeof fixtureIcons

export const buttonVariants = [
	'primary',
	'secondary',
	'tertiary',
	'ghost',
] as const

export type ButtonItem = {
	key: string
	label?: string
	leading?: FixtureIconName
	trailing?: FixtureIconName
	/** Icon-only button. */
	icon?: FixtureIconName
	ariaLabel?: string
	active?: boolean
	disabled?: boolean
}

/** Button case: one row per variant, each row the same six compositions. */
export const buttonRows = buttonVariants.map((variant) => ({
	variant,
	items: [
		{ key: 'label', label: 'Continue' },
		{ key: 'leading', label: 'New file', leading: 'plus' },
		{ key: 'trailing', label: 'Next', trailing: 'arrowRight' },
		{ key: 'icon', icon: 'settings', ariaLabel: 'Settings' },
		{ key: 'active', label: 'Active', active: true },
		{ key: 'disabled', label: 'Disabled', disabled: true },
	] satisfies ButtonItem[] as ButtonItem[],
}))

export const switchRows = [
	{ key: 'wifi', label: 'Wi-Fi', checked: false },
	{ key: 'bluetooth', label: 'Bluetooth', checked: true },
	{ key: 'airplane', label: 'Airplane mode', checked: false, disabled: true },
	{ key: 'hotspot', label: 'Hotspot', checked: true, disabled: true },
] as const

export const dropdownItems = [
	{ label: 'Edit', icon: 'pencil' as FixtureIconName },
	{ label: 'Duplicate', icon: 'copy' as FixtureIconName },
	{ label: 'Copy link', icon: 'link' as FixtureIconName },
	{ label: 'Settings', icon: 'settings' as FixtureIconName },
] as const

/**
 * Single mode starts on row 1; multi mode starts with a merged run and a lone
 * row.
 */
export const dropdownInitial = {
	single: 1,
	multi: [0, 1, 3],
} as const

/**
 * Dialog case: `?mode=` picks the composition. `default` is the small centered
 * dialog; `lg` and `xl` the wider ones; `top` anchors the panel 12dvh from the
 * top; `menu` puts a Dropdown inside (its popup lands one surface step above
 * the dialog); `nested` opens a second dialog from the first (surface level 8);
 * `contained` scopes a non-modal dialog to a bounded region; `right` and `left`
 * are full-height sheets (`placement`, Glaze only).
 */
export const dialogModes = [
	'default',
	'lg',
	'xl',
	'top',
	'menu',
	'nested',
	'contained',
	'right',
	'left',
] as const
export type DialogMode = (typeof dialogModes)[number]

export const dialogCopy = {
	trigger: 'Open dialog',
	title: 'Invite teammates',
	description: 'Anyone with the link can join this workspace as a viewer.',
	cancel: 'Cancel',
	confirm: 'Send invite',
	menuTrigger: 'Role',
	nestedTrigger: 'Review access',
	nestedTitle: 'Review access',
	nestedDescription: 'Changes apply as soon as you confirm.',
	nestedConfirm: 'Confirm',
	containedHeight: 320,
	containedWidth: 480,
} as const

export const drawerCopy = {
	trigger: 'Menu',
	items: ['Overview', 'Projects', 'Activity', 'Settings', 'Billing'],
} as const

/** Checkbox and radio groups share the four rows; the labels are plain. */
export const listItems = [
	{ label: 'Email' },
	{ label: 'Push notifications' },
	{ label: 'Text messages' },
	{ label: 'In-app banners' },
] as const

/**
 * Checkbox group starts with a merged run (rows 0-1) and a lone row (3), so
 * toggling row 2 merges all four and toggling row 1 splits them again. The
 * radio group starts on row 1.
 */
export const checkboxInitial = [0, 1, 3] as const
export const radioInitial = 1

/**
 * Tabs share four tabs. `mode=icons` adds the glyphs; `mode=active-label` also
 * shows only the selected tab's text.
 */
export const tabItems = [
	{ value: 'overview', label: 'Overview', icon: 'pencil' as FixtureIconName },
	{ value: 'activity', label: 'Activity', icon: 'link' as FixtureIconName },
	{ value: 'settings', label: 'Settings', icon: 'settings' as FixtureIconName },
	{ value: 'billing', label: 'Billing', icon: 'copy' as FixtureIconName },
] as const

/**
 * Tooltip case: four triggers, one per side, in a grid wide enough that every
 * label stays inside the captured region. `mode=open` forces them open (static
 * frames), `mode=follow` swaps in one wide trigger whose label follows the
 * pointer.
 */
export const tooltipItems = [
	{ side: 'top', label: 'Top', content: 'Add to library' },
	{ side: 'right', label: 'Right', content: 'Open in a new tab' },
	{ side: 'left', label: 'Left', content: 'Copy link' },
	{ side: 'bottom', label: 'Bottom', content: 'Share' },
] as const

export type SelectItemData = {
	value: string
	label: string
	icon: FixtureIconName
	disabled?: boolean
}

/**
 * Select case: rows 0-2 sit in the "Actions" group, a separator, then the rest.
 * Row 3 is disabled. Modes: `default` (a value is chosen), `empty`
 * (placeholder), `borderless`, `error`.
 */
export const selectGroups = [
	{
		label: 'Actions',
		items: [
			{ value: 'edit', label: 'Edit', icon: 'pencil' },
			{ value: 'duplicate', label: 'Duplicate', icon: 'copy' },
			{ value: 'link', label: 'Copy link', icon: 'link' },
		],
	},
	{
		label: null,
		items: [
			{ value: 'archive', label: 'Archive', icon: 'plus', disabled: true },
			{ value: 'settings', label: 'Settings', icon: 'settings' },
		],
	},
] as const satisfies readonly {
	label: string | null
	items: readonly SelectItemData[]
}[]

export const selectInitial = 'duplicate'
export const selectPlaceholder = 'Pick an action'
export const selectError = 'Choose an action'

/**
 * Combobox case: object items, so labels and values differ in case. Modes:
 * `default` (a value is chosen), `empty`, `clearable`, `borderless`, `error`,
 * `create` (a create row for unmatched queries), `multiple` (chips) and
 * `multiple-hide` (chosen items leave the list).
 */
export const comboboxItems = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'apricot', label: 'Apricot' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'blueberry', label: 'Blueberry' },
	{ value: 'cherry', label: 'Cherry' },
	{ value: 'grape', label: 'Grape' },
	{ value: 'mango', label: 'Mango' },
] as const

export const comboboxInitial = {
	single: 'banana',
	multiple: ['apple', 'cherry'],
} as const
export const comboboxPlaceholder = 'Search fruit…'
export const comboboxError = 'Choose a fruit'
export const comboboxEmpty = 'No fruit found.'
export const accordionItems = [
	{
		value: 'what',
		label: 'What is fluid hover?',
		body: 'One highlight glides to the nearest row instead of switching on and off.',
	},
	{
		value: 'how',
		label: 'How does it open?',
		body: 'The panel springs to its measured height while its text fades in ahead of the clip edge. Rows below move with it.',
	},
	{
		value: 'why',
		label: 'Why a tint?',
		body: 'An open row keeps a quiet background so the page remembers what you chose.',
	},
	{
		value: 'locked',
		label: 'Locked item',
		body: 'Disabled rows do not open.',
		disabled: true,
	},
] as const

/**
 * Accordion modes (`?mode=`): default (single, tints the item), `trigger`
 * (tints the open row on hover only), `multiple`, `fixed` (single, not
 * collapsible).
 */
export const accordionInitial = {
	single: 'how',
	multiple: ['what', 'why'],
} as const
export type SliderValuePosition =
	| 'left'
	| 'right'
	| 'top'
	| 'bottom'
	| 'tooltip'
export type SliderRow = {
	key: string
	label?: string
	value: number | [number, number]
	min?: number
	max?: number
	step?: number
	/** Discrete value list (compact engine). */
	steps?: number[]
	showSteps?: boolean
	valuePosition?: SliderValuePosition
	/** Default-size layout. */
	variant?: 'pips' | 'scrubber'
	/** Named formatter from `sliderFormats`. */
	format?: keyof typeof sliderFormats
	disabled?: boolean
}

export const sliderFormats = {
	percent: (v: number) => `${v}%`,
	speed: (v: number) => `${v}×`,
}

/**
 * Slider case. `mode=default` rows set no compact-only prop, so the engine
 * follows the density (comfortable pips/scrubber at default, the compact thumb
 * design at compact). `mode=features` rows use ranges, step lists, step dots
 * and value positions, which always render the compact engine.
 */
export const sliderRows: Record<'default' | 'features', SliderRow[]> = {
	default: [
		{ key: 'volume', label: 'Volume', value: 4, max: 10, variant: 'pips' },
		{ key: 'bass', label: 'Bass', value: 0, max: 5, variant: 'pips' },
		{
			key: 'opacity',
			label: 'Opacity',
			value: 60,
			variant: 'scrubber',
			format: 'percent',
		},
		{
			key: 'brightness',
			label: 'Brightness',
			value: 30,
			variant: 'scrubber',
			format: 'percent',
			disabled: true,
		},
	],
	features: [
		{
			key: 'price',
			label: 'Price',
			value: [20, 70],
			step: 5,
			valuePosition: 'top',
		},
		{
			key: 'speed',
			label: 'Speed',
			value: 1,
			steps: [0.5, 0.75, 1, 1.25, 1.5, 2],
			showSteps: true,
			valuePosition: 'right',
			format: 'speed',
		},
		{
			key: 'grid',
			label: 'Grid',
			value: 30,
			step: 10,
			showSteps: true,
			valuePosition: 'bottom',
		},
		{ key: 'zoom', label: 'Zoom', value: 50, valuePosition: 'tooltip' },
		{
			key: 'band',
			label: 'Band',
			value: [30, 60],
			step: 10,
			showSteps: true,
			valuePosition: 'tooltip',
		},
		{
			key: 'locked',
			label: 'Locked',
			value: 40,
			valuePosition: 'left',
			disabled: true,
		},
	],
}

/**
 * Command menu case (`?mode=`): `default` (grouped rows with descriptions,
 * shortcuts and a disabled row, suggestions first, the footer), `tabs` (subtle
 * tabs under the field), `short` (a few rows, no scrolling: the panel height
 * follows the filter) and `dialog` (a trigger, `mod+k` and the modal shell).
 * The rows overflow the 360px panel in `default` and `tabs`, which draws the
 * scroll fade and the divider.
 */
export type CommandItemFixture = {
	value: string
	label: string
	description?: string
	icon?: FixtureIconName
	shortcut?: string
	keywords?: string[]
	group?: string
	disabled?: boolean
}

export const commandItems: CommandItemFixture[] = [
	{
		value: 'new-file',
		label: 'New file',
		description: 'Blank document',
		icon: 'plus',
		shortcut: 'mod+n',
		keywords: ['create'],
		group: 'Actions',
	},
	{
		value: 'duplicate',
		label: 'Duplicate',
		description: 'Copy this file',
		icon: 'copy',
		shortcut: 'mod+d',
		group: 'Actions',
	},
	{ value: 'rename', label: 'Rename', icon: 'pencil', group: 'Actions' },
	{
		value: 'copy-link',
		label: 'Copy link',
		icon: 'link',
		shortcut: 'mod+shift+c',
		group: 'Actions',
	},
	{
		value: 'export',
		label: 'Export as PDF',
		description: 'Pro plan',
		icon: 'arrowRight',
		group: 'Actions',
		disabled: true,
	},
	{
		value: 'theme',
		label: 'Toggle dark mode',
		icon: 'moon',
		shortcut: 'mod+shift+l',
		group: 'Actions',
	},
	{ value: 'home', label: 'Home', icon: 'house', group: 'Go to' },
	{ value: 'calendar', label: 'Calendar', icon: 'calendar', group: 'Go to' },
	{
		value: 'search',
		label: 'Search everywhere',
		icon: 'search',
		shortcut: 'mod+p',
		group: 'Go to',
	},
	{
		value: 'settings',
		label: 'Settings',
		icon: 'settings',
		shortcut: 'mod+,',
		group: 'Go to',
	},
]
export const commandSuggestions = ['calendar', 'new-file']
export const commandTabs = [
	{ value: 'all', label: 'All' },
	{ value: 'Actions', label: 'Actions' },
	{ value: 'Go to', label: 'Go to' },
]
export const commandShort = ['new-file', 'home', 'settings', 'theme']
export const commandCopy = {
	empty: 'No results.',
	trigger: 'Open',
	panelWidth: 520,
	panelMaxHeight: 360,
} as const

/**
 * Dropdown search (`?mode=search|search-multi`): a menu with a DropdownSearch
 * over ten languages, single choice (English) or multiple (Arabic, Bengali,
 * French: a merged run and a lone row).
 */
export const dropdownSearchItems = [
	'Auto detect',
	'Albanian',
	'Arabic',
	'Bengali',
	'Chinese',
	'Dutch',
	'English',
	'French',
	'German',
	'Hindi',
] as const
export const dropdownSearchInitial = {
	single: 'English',
	multiple: ['Arabic', 'Bengali', 'French'],
} as const
export const dropdownSearchCopy = {
	trigger: 'Language',
	placeholder: 'Search languages',
	empty: 'No languages found',
} as const

/**
 * Color picker case (`?mode=`): `default` (the HEX panel with swatches and a
 * value that is not on one), `rgb`, `hsl`, `oklch` (the other formats), `alpha`
 * (a translucent start), `popover` (the trigger and the panel it opens),
 * `format` (the panel with the format menu forced open) and `compact` rows are
 * the size theme's. One swatch is a CSS name, resolved after mount.
 */
export const colorPickerCopy = {
	value: '#6B97FF',
	alphaValue: 'rgba(107, 151, 255, 0.5)',
	swatches: [
		'#EF4444',
		'#F59E0B',
		'#22C55E',
		'#6B97FF',
		'#8B5CF6',
		'#171717',
		'rgba(107, 151, 255, 0.5)',
		'tomato',
	],
	triggerLabel: 'Accent',
} as const
