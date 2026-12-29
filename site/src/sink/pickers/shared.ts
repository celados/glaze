import { contrastRatio, parseColor, type Color } from '@ui-sdk/core/color'

const white = parseColor('#fff')!
const black = parseColor('#000')!

export { black, white }

/** Black or white, whichever reads better on `color`. */
export const readableInk = (color: Color) =>
	contrastRatio(color, white) >= contrastRatio(color, black) ? white : black
