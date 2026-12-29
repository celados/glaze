import { FrameTick } from '@celados/glaze/primitives/control-frame'
import { timeInputStyle } from '@celados/glaze/stylex/time-input'
import * as stylex from '@stylexjs/stylex'
import {
	TimeInput,
	TimeInputSegment,
	type TimeInputState,
} from '@ui-sdk/solid/time-input'
import { For } from 'solid-js'

import { TimeInput as GlazeTimeInput } from '../../src/components/time-input'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a time input built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/time-input`), the tick
// (`primitives/control-frame`) and the look (`stylex/time-input`). The
// pre-bound `TimeInput` sits beside it; tests/storybook/time-input.spec.ts
// checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function TimeInputComposed() {
	const d = timeInputStyle()
	return (
		<div {...stylex.attrs(s.column)}>
			<TimeInput
				locale="en-US"
				aria-label="Composed"
				defaultValue="09:30"
				{...d.root()}
			>
				{(state: TimeInputState) => (
					<>
						<For each={state.segments} keyed={(segment) => segment.key}>
							{(segment) => (
								<TimeInputSegment segment={segment()} {...d.segment()} />
							)}
						</For>
						<FrameTick {...d.tick()} path={d.tickPath()} />
					</>
				)}
			</TimeInput>
			<GlazeTimeInput
				locale="en-US"
				aria-label="Pre-bound"
				defaultValue="09:30"
			/>
		</div>
	)
}
