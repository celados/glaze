import { createSwitchDrag } from '@celados/glaze/motion/switch'
import { toSolid } from '@celados/glaze/stylex/compose'
import { switchStyle } from '@celados/glaze/stylex/switch'
import * as stylex from '@stylexjs/stylex'
import { Switch, SwitchThumb } from '@ui-sdk/solid/switch'

import { Switch as GlazeSwitch } from '../../src/components/switch'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a labeled switch built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/switch`), the look (`stylex/switch`) and the drag
// (`motion/switch`), imported through the package subpaths. The pre-bound
// `Switch` sits beside it; tests/storybook/switch.spec.ts checks that both
// behave alike (role, name, checked state, the row press and the drag).

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

function ComposedSwitch(props: { label: string; defaultChecked?: boolean }) {
	const sw = switchStyle()
	const drag = createSwitchDrag()
	return (
		<label {...sw.row()} {...drag}>
			<Switch {...sw.track()} defaultChecked={props.defaultChecked}>
				<SwitchThumb {...sw.thumb()} />
			</Switch>
			<span {...sw.label()}>{props.label}</span>
		</label>
	)
}

export function SwitchComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<ComposedSwitch label="Composed" />
			<GlazeSwitch label="Pre-bound" />
		</div>
	)
}
