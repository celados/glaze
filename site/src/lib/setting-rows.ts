import {
	BRANDS,
	GRAYS,
	MODES,
	SCALINGS,
	SHAPES,
	SIZES,
	type Settings,
} from '../../gateway/src/settings'

/**
 * One setting, a word of the settings sentence (FF's settings-sentence): its
 * name (the word's tooltip and the shortcut toast), the key that cycles it, its
 * values in list order.
 */
export type SettingRow<K extends keyof Settings = keyof Settings> = {
	key: K
	label: string
	/** The bare key that steps to the next value (Shift: the previous one). */
	shortcut: string
	values: readonly Settings[K][]
	/** A color dot before the value, and a color square by each in its list. */
	swatch?: 'brand' | 'gray'
}

const titled = (value: string) =>
	value.charAt(0).toUpperCase() + value.slice(1).replace('-', ' ')

/** How a value reads in a list, the command menu and the shortcut toast. */
export const valueLabel = (value: string) => titled(value)

const row = <K extends keyof Settings>(spec: SettingRow<K>) =>
	spec as unknown as SettingRow

/**
 * The settings in the sentence's order: FF's Theme, Accent, Radius and Size,
 * with Glaze's Gray and Scaling in the same form. FF's heading font, icons,
 * hover and primitive have no Glaze setting and are left out.
 */
export const SETTING_ROWS: SettingRow[] = [
	row({ key: 'mode', label: 'Theme', shortcut: 'T', values: MODES }),
	row({
		key: 'brand',
		label: 'Accent',
		shortcut: 'A',
		values: BRANDS,
		swatch: 'brand',
	}),
	row({
		key: 'gray',
		label: 'Gray',
		shortcut: 'G',
		values: GRAYS,
		swatch: 'gray',
	}),
	row({ key: 'shape', label: 'Radius', shortcut: 'R', values: SHAPES }),
	row({ key: 'size', label: 'Size', shortcut: 'S', values: SIZES }),
	row({ key: 'scaling', label: 'Scaling', shortcut: 'Z', values: SCALINGS }),
]
