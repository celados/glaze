import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { toastStyle } from '@celados/glaze/stylex/toast'
import * as stylex from '@stylexjs/stylex'
import {
	createToaster,
	Toast,
	ToastDescription,
	ToastRegion,
	ToastTitle,
} from '@ui-sdk/solid/toast'
import { onCleanup } from 'solid-js'

import {
	createToaster as createGlazeToaster,
	ToastRegion as GlazeToastRegion,
} from '../../src/components/toast'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a toast stack from the public layers only, UI
// SDK's parts (`primitives/toast`) and the look (`stylex/toast`), beside the
// pre-bound region, each with its own toaster. tests/storybook/toast.spec.ts
// checks that both behave alike.

const s = stylex.create({
	row: { display: 'flex', gap: size.gap, padding: 16 },
})

export function ToastComposed() {
	const composed = createToaster()
	const preBound = createGlazeToaster()
	onCleanup(() => {
		composed.dismiss()
		preBound.dismiss()
	})
	const t = toastStyle()
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() =>
					composed('Composed toast', { description: 'From the layers' })
				}
			>
				Composed
			</button>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() =>
					preBound('Pre-bound toast', { description: 'From the layers' })
				}
			>
				Pre-bound
			</button>
			<ToastRegion
				toaster={composed}
				align="start"
				aria-label="Composed notifications"
				{...t.region()}
			>
				{() => (
					<Toast {...t.toast()}>
						<div {...t.text()}>
							<ToastTitle {...t.title()} />
							<ToastDescription {...t.description()} />
						</div>
					</Toast>
				)}
			</ToastRegion>
			<GlazeToastRegion
				toaster={preBound}
				aria-label="Pre-bound notifications"
			/>
		</div>
	)
}
