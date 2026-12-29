import * as stylex from '@stylexjs/stylex'

import { brands, grays, type GrayId } from '../../src/styles/theme-catalog'
import { colors } from '../../src/styles/tokens.stylex'

// The `system` bundles against the stock light and dark ones: each case
// renders the stock bundle and the system bundle under the matching literal
// `color-scheme`, so tests/system-themes.spec.ts can compare every themed
// variable's computed value. Covers FF's neutral mode, a generated gray and a
// generated brand scale.

const cases: { id: string; gray: GrayId }[] = [
	{ id: 'neutral', gray: 'neutral' },
	{ id: 'slate', gray: 'slate' },
]

export function SystemThemeProbe() {
	return (
		<div data-overlay-var={colors.overlay}>
			{cases.flatMap(({ id, gray }) =>
				(['light', 'dark'] as const).flatMap((mode) => [
					<div
						data-probe={`${id}-${mode}-stock`}
						{...stylex.props(...grays[gray][mode], ...brands.violet[mode])}
						style={{ 'color-scheme': mode }}
					/>,
					<div
						data-probe={`${id}-${mode}-system`}
						{...stylex.props(...grays[gray].system, ...brands.violet.system)}
						style={{ 'color-scheme': mode }}
					/>,
				]),
			)}
		</div>
	)
}
