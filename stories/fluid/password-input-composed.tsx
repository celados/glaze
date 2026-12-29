import { ControlFrame } from '@celados/glaze/primitives/control-frame'
import { passwordInputStyle } from '@celados/glaze/stylex/password-input'
import * as stylex from '@stylexjs/stylex'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
	type PasswordInputState,
} from '@ui-sdk/solid/password-input'

import { IconEye, IconEyeOff } from '../../src/components/icons'
import {
	PasswordInput as GlazePasswordInput,
	PasswordInputControl as GlazeControl,
	PasswordInputToggle as GlazeToggle,
} from '../../src/components/password-input'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a password input built the way an app builds
// its own, from the public layers only
// (docs/ui-sdk-migration/utilisation-layer.md): UI SDK's parts
// (`primitives/password-input`), the control frame
// (`primitives/control-frame`) and the look (`stylex/password-input`). The
// pre-bound parts sit beside it; tests/storybook/password-input.spec.ts
// checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function PasswordInputComposed() {
	const p = passwordInputStyle()
	return (
		<div {...stylex.props(s.column)}>
			<PasswordInput
				defaultValue="composed"
				render={(attrs) => <ControlFrame {...attrs} />}
				{...p.root()}
			>
				<PasswordInputControl
					aria-label="Composed"
					data-frame-control=""
					{...p.control()}
				/>
				<PasswordInputToggle aria-label="Show password" {...p.toggle()}>
					{(state: PasswordInputState) =>
						state.visible ? (
							<IconEyeOff aria-hidden="true" {...p.toggleIcon()} />
						) : (
							<IconEye aria-hidden="true" {...p.toggleIcon()} />
						)
					}
				</PasswordInputToggle>
			</PasswordInput>
			<GlazePasswordInput defaultValue="pre-bound">
				<GlazeControl aria-label="Pre-bound" />
				<GlazeToggle />
			</GlazePasswordInput>
		</div>
	)
}
