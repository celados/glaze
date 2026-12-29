import * as stylex from '@stylexjs/stylex'

import { colors, font, size } from './tokens.stylex'

// Label in the Fluid Functionalism look on UI SDK's Label
// (docs/ui-sdk-migration/components/label.md): FF's control label (the
// Slider's and the Switch row's), the body size in the foreground ink at the
// regular weight. `muted` is the Field's compound label. A label that wraps
// its control lays them out in a row, the control first, one gap apart. UI SDK
// already keeps a double click from selecting the text.

export const labelStyles = stylex.create({
	root: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: size.gap,
		width: 'fit-content',
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		color: colors.foreground,
		cursor: 'default',
	},
	muted: { color: colors.mutedForeground },
})
