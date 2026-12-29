import { otpInputStyle } from '@celados/glaze/stylex/otp-input'
import * as stylex from '@stylexjs/stylex'
import {
	OTPInput,
	OTPInputGroup,
	OTPInputSlot,
	type OTPInputSlotState,
} from '@ui-sdk/solid/otp-input'
import { For, Show } from 'solid-js'

import { OTPInput as GlazeOTPInput } from '../../src/components/otp-input'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": an OTP input built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/otp-input`) and the look (`stylex/otp-input`).
// The pre-bound `OTPInput` sits beside it; tests/storybook/otp-input.spec.ts
// checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function OTPInputComposed() {
	const o = otpInputStyle()
	return (
		<div {...stylex.props(s.column)}>
			<OTPInput maxLength={4} aria-label="Composed" {...o.root()}>
				<OTPInputGroup {...o.group()}>
					<For each={[0, 1, 2, 3]}>
						{(index) => (
							<OTPInputSlot index={index} {...o.slot()}>
								{(state: OTPInputSlotState) => (
									<Show when={state.hasFakeCaret} fallback={state.char}>
										<span {...o.caret()} />
									</Show>
								)}
							</OTPInputSlot>
						)}
					</For>
				</OTPInputGroup>
			</OTPInput>
			<GlazeOTPInput maxLength={4} aria-label="Pre-bound" />
		</div>
	)
}
