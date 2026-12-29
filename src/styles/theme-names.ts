import {
	pill,
	rounded,
	shapeLarge,
	shapeNone,
	shapeSmall,
	sharp,
} from './shapes.stylex'
import { compact, defaultSize } from './sizes.stylex'

// Named lookups for the per-component `size` / `shape` pins. A pin applies the
// same theme a region would, on the component's own root, which is FF's
// SizeProvider/ShapeProvider as CSS. Components import this module, so it must
// reach only the shape and size themes: importing the mode or brand themes here
// would put them in every app's stylesheet.
export type ShapeName =
	| 'none'
	| 'small'
	| 'rounded'
	| 'large'
	| 'pill'
	| 'sharp'
export type SizeName = 'default' | 'compact'
export type ModeName = 'light' | 'dark'

export const shapeThemes = {
	none: shapeNone,
	small: shapeSmall,
	rounded,
	large: shapeLarge,
	pill,
	sharp,
} as const
export const sizeThemes = { default: defaultSize, compact } as const
