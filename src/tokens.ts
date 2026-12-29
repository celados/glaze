// The token barrel: the variable groups plus the default themes, shapes and
// sizes. StyleX emits every theme of each module it reaches, so this barrel
// costs those themes' CSS; brands and tinted grays are per-theme modules
// (`@celados/glaze/tokens/brands/<id>.stylex`, `.../grays/<id>.stylex`) and the
// whole stock catalogue is `@celados/glaze/tokens/catalog`, never re-exported here.
export {
	brand,
	brandScale,
	colors,
	fixed,
	font,
	grayScale,
	layer,
	media,
	metrics,
	motion,
	scaling,
	shadows,
	shape,
	size,
	spacing,
	surfaces,
	typography,
} from './styles/tokens.stylex'
export { danger, info, success, warning } from './styles/status.stylex'
export {
	colorStyles,
	type Color,
	type ColorBundle,
	type StatusColor,
} from './styles/color'
export { themes } from './styles/themes.stylex'
export {
	motionTheme,
	type MotionThemeTiers,
	type MotionTier,
	type MotionTokens,
} from './styles/motion-theme'
export { motionTokens } from './motion/fluid/motion-tokens'
export { surfaceScope } from './styles/elevation.stylex'
export { shapes, type ShapeId } from './styles/shapes.stylex'
export { sizes, type SizeId } from './styles/sizes.stylex'
export {
	shapeThemes,
	sizeThemes,
	type ModeName,
	type ShapeName,
	type SizeName,
} from './styles/theme-names'
