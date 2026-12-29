import { FrameTick } from '@celados/glaze/primitives/control-frame'
import { dateInputStyle } from '@celados/glaze/stylex/date-input'
import * as stylex from '@stylexjs/stylex'
import {
	DateInput,
	DateInputSegment,
	type DateInputState,
} from '@ui-sdk/solid/date-input'
import { For } from 'solid-js'

import { DateInput as GlazeDateInput } from '../../src/components/date-input'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a date input built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/date-input`), the tick
// (`primitives/control-frame`) and the look (`stylex/date-input`). The
// pre-bound `DateInput` sits beside it; tests/storybook/date-input.spec.ts
// checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function DateInputComposed() {
	const d = dateInputStyle()
	return (
		<div {...stylex.props(s.column)}>
			<DateInput
				locale="en-US"
				aria-label="Composed"
				defaultValue="2026-11-02"
				{...d.root()}
			>
				{(state: DateInputState) => (
					<>
						<For each={state.segments} keyed={(segment) => segment.key}>
							{(segment) => (
								<DateInputSegment segment={segment()} {...d.segment()} />
							)}
						</For>
						<FrameTick {...d.tick()} path={d.tickPath()} />
					</>
				)}
			</DateInput>
			<GlazeDateInput
				locale="en-US"
				aria-label="Pre-bound"
				defaultValue="2026-11-02"
			/>
		</div>
	)
}
