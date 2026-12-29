import { button } from '@celados/glaze/stylex/button'
import { Switch } from '@celados/glaze/switch'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { shell } from './shell.styles'

/**
 * A style function and a styled component on the behavior layer (UI SDK's
 * Switch), server-rendered and hydrated.
 */
export function Smoke() {
	const [saves, setSaves] = createSignal(0)
	return (
		<section data-testid="smoke" {...stylex.props(shell.row)}>
			<button
				type="button"
				data-testid="button"
				{...button()}
				onClick={() => setSaves((count) => count + 1)}
			>
				Saved {saves()}
			</button>
			<Switch data-testid="switch" label="Notifications" />
		</section>
	)
}
