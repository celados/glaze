import { KeyCaps } from '@celados/glaze/kbd'
import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { tooltipStyle, tooltipStyleList } from '@celados/glaze/stylex/tooltip'
import * as stylex from '@stylexjs/stylex'
import {
	Tooltip,
	TooltipContent,
	TooltipShortcut,
	TooltipTrigger,
} from '@ui-sdk/solid/tooltip'

import {
	Tooltip as GlazeTooltip,
	TooltipContent as GlazeTooltipContent,
	TooltipTrigger as GlazeTooltipTrigger,
} from '../../src/components/tooltip'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a tooltip from the public layers only, UI SDK's
// parts (`primitives/tooltip`) and the look (`stylex/tooltip`), beside the
// pre-bound one; the shortcut's caps are `KeyCaps` through the shortcut part's
// `render`. tests/storybook/tooltip.spec.ts checks that both behave alike.

const s = stylex.create({
	row: { display: 'flex', gap: size.gap, padding: 16 },
})

export function TooltipComposed() {
	const look = tooltipStyle()
	const parts = tooltipStyleList()
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<Tooltip shortcut="mod+k">
				<TooltipTrigger
					render={(trigger) => (
						<button {...trigger} {...button({ variant: 'secondary' })}>
							Composed
						</button>
					)}
				/>
				<TooltipContent {...look.content()}>
					Search{' '}
					<TooltipShortcut
						render={(part) => (
							<KeyCaps
								{...part}
								keys="mod+k"
								styles={parts.shortcutCaps}
								capStyles={parts.shortcutCap}
							/>
						)}
					/>
				</TooltipContent>
			</Tooltip>
			<GlazeTooltip shortcut="mod+k">
				<GlazeTooltipTrigger
					render={(trigger) => (
						<button {...trigger} {...button({ variant: 'secondary' })}>
							Pre-bound
						</button>
					)}
				/>
				<GlazeTooltipContent>Search</GlazeTooltipContent>
			</GlazeTooltip>
		</div>
	)
}
