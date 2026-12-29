import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { ControlFrame } from '@celados/glaze/primitives/control-frame'
import { numberInputStyle } from '@celados/glaze/stylex/number-input'
import * as stylex from '@stylexjs/stylex'
import {
	NumberInput,
	NumberInputControl,
	NumberInputDecrement,
	NumberInputGroup,
	NumberInputIncrement,
} from '@ui-sdk/solid/number-input'

import { IconMinus, IconPlus } from '../../src/components/icons'
import {
	NumberInput as GlazeNumberInput,
	NumberInputControl as GlazeControl,
	NumberInputDecrement as GlazeDecrement,
	NumberInputGroup as GlazeGroup,
	NumberInputIncrement as GlazeIncrement,
} from '../../src/components/number-input'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a number input built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/number-input`), the control frame
// (`primitives/control-frame`) and the look (`stylex/number-input`), through
// the package subpaths. The pre-bound parts sit beside it;
// tests/storybook/number-input.spec.ts checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function NumberInputComposed() {
	const n = numberInputStyle()
	return (
		<div {...stylex.attrs(s.column)}>
			<NumberInput defaultValue={3} min={0} max={5} {...n.root()}>
				<NumberInputGroup
					render={(p) => (
						<ControlFrame
							{...p}
							ref={motion((element: HTMLElement) =>
								attachFluidHover(element, {
									rows: '[data-slot="number-input-decrement"], [data-slot="number-input-increment"]',
									axis: 'x',
									highlight: n.highlight(),
								}),
							)}
						/>
					)}
					{...n.group()}
				>
					<NumberInputControl
						aria-label="Composed"
						data-frame-control=""
						{...n.control()}
					/>
					<NumberInputDecrement aria-label="Decrease" {...n.decrement()}>
						<IconMinus aria-hidden="true" {...n.stepIcon()} />
					</NumberInputDecrement>
					<NumberInputIncrement aria-label="Increase" {...n.increment()}>
						<IconPlus aria-hidden="true" {...n.stepIcon()} />
					</NumberInputIncrement>
				</NumberInputGroup>
			</NumberInput>
			<GlazeNumberInput defaultValue={3} min={0} max={5}>
				<GlazeGroup>
					<GlazeControl aria-label="Pre-bound" />
					<GlazeDecrement />
					<GlazeIncrement />
				</GlazeGroup>
			</GlazeNumberInput>
		</div>
	)
}
