import * as Sdk from '@ui-sdk/solid/otp-input'
import { For, omit, Show, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { OTPInputStyleOptions } from '../stylex/otp-input'

import { withStyleX } from '../stylex/compose'
import { otpInputStyle } from '../stylex/otp-input'
import { IconMinus } from './icons'

// OTP Input on UI SDK (docs/ui-sdk-migration/components/otp-input.md): UI
// SDK's root and model verbatim (`node_modules/@ui-sdk/solid/docs/components/
// otp-input.md`). UI SDK owns the one native input (paste, autofill, undo,
// the pattern, the form) and the slots' state; Glaze renders the slots, in
// groups with a dash between, and draws each as a small field box with a
// blinking caret. Built from public layers only: `primitives/otp-input` and
// `stylex/otp-input`.

type OTPInputOwn = {
	/** Pins the slots to one density step; omitted, they follow the size theme. */
	size?: OTPInputStyleOptions['size']
	/**
	 * How the slots are grouped, a dash between groups: `[3, 3]` for 123-456.
	 * There is always one slot per character of `maxLength`: counts past it are
	 * dropped, and slots the counts leave over form a last group. Omitted, one
	 * group of `maxLength`.
	 */
	groups?: readonly number[]
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `OTPInput` props verbatim (docs: `@ui-sdk/solid`
 * `components/otp-input.md`): `value`, `defaultValue`, `onValueChange(value,
 * details)`, `onValueCommit(value, details)` (a full code), `maxLength`
 * (default 6), `pattern` (`"digits"`, `"letters"`, `"alphanumeric"` or a
 * RegExp), `inputMode`, `textAlign`, `autoComplete`, `disabled`, `readOnly`,
 * `required`, `name`, `form`, `controller`, `debug`, `render` and the element's
 * attributes (`id`, `aria-label`, `aria-labelledby`, `aria-describedby`,
 * `aria-invalid` go to the input). `children` is withheld: Glaze renders the
 * slots (`groups` arranges them).
 */
export type OTPInputProps = Omit<
	ComponentProps<typeof Sdk.OTPInput>,
	keyof OTPInputOwn | 'children'
> &
	OTPInputOwn

const own = ['size', 'groups', 'styles'] as const

/**
 * A one-time code: a box per character, one native input underneath, so typing,
 * paste, autofill and undo work as in any text field. Name it with a Field's
 * label or `aria-label`.
 */
export function OTPInput(props: OTPInputProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const look = () => otpInputStyle({ size: props.size })
	// The slot indexes of each group, in order.
	const runs = () => {
		const length = props.maxLength ?? 6
		const out: number[][] = []
		let next = 0
		for (const count of props.groups ?? []) {
			const run: number[] = []
			while (run.length < count && next < length) run.push(next++)
			if (run.length) out.push(run)
		}
		if (next < length)
			out.push(Array.from({ length: length - next }, () => next++))
		return out
	}
	return (
		<Sdk.OTPInput
			{...rest}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			<For each={runs()}>
				{(run, index) => (
					<>
						<Show when={index() > 0}>
							<Sdk.OTPInputSeparator {...look().separator()}>
								<IconMinus aria-hidden="true" {...look().separatorIcon()} />
							</Sdk.OTPInputSeparator>
						</Show>
						<Sdk.OTPInputGroup {...look().group()}>
							<For each={run}>
								{(slot) => (
									<Sdk.OTPInputSlot index={slot} {...look().slot()}>
										{(state: Sdk.OTPInputSlotState) => (
											<Show when={state.hasFakeCaret} fallback={state.char}>
												<span {...look().caret()} />
											</Show>
										)}
									</Sdk.OTPInputSlot>
								)}
							</For>
						</Sdk.OTPInputGroup>
					</>
				)}
			</For>
		</Sdk.OTPInput>
	)
}

export {
	createOTPInputController,
	type OTPInputChangeOptions,
	type OTPInputController,
	type OTPInputPattern,
	type OTPInputSlotState,
	type OTPInputState,
	type OTPInputValueChangeReason,
} from '@ui-sdk/solid/otp-input'
