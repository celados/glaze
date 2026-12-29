import { IconPin } from '@celados/glaze/icons'
import { toSolid } from '@celados/glaze/stylex/compose'
import { toggleStyle } from '@celados/glaze/stylex/toggle'
import * as stylex from '@stylexjs/stylex'
import { Toggle, ToggleGroup, ToggleIcon } from '@ui-sdk/solid/toggle'

import {
	Toggle as GlazeToggle,
	ToggleGroup as GlazeToggleGroup,
} from '../../src/components/toggle'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a toggle and a toggle group built the way an
// app builds its own, from the public layers only
// (docs/ui-sdk-migration/utilisation-layer.md): UI SDK's parts
// (`primitives/toggle`) and the look (`stylex/toggle`), imported through the
// package subpaths. The pre-bound ones sit beside them;
// tests/storybook/toggle.spec.ts checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function ToggleComposed() {
	const t = toggleStyle({ leadingIcon: true })
	const plain = toggleStyle()
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<Toggle {...t.toggle()}>
				<ToggleIcon {...t.icon()}>
					<IconPin {...t.glyph()} />
				</ToggleIcon>
				<span {...t.label()}>Composed pin</span>
			</Toggle>
			<ToggleGroup aria-label="Composed view" {...plain.group()}>
				<Toggle value="list" {...plain.toggle()}>
					<span {...plain.label()}>List</span>
				</Toggle>
				<Toggle value="grid" {...plain.toggle()}>
					<span {...plain.label()}>Grid</span>
				</Toggle>
			</ToggleGroup>
			<GlazeToggle label="Pre-bound pin" icon={IconPin} />
			<GlazeToggleGroup aria-label="Pre-bound view">
				<GlazeToggle value="list" label="List" />
				<GlazeToggle value="grid" label="Grid" />
			</GlazeToggleGroup>
		</div>
	)
}
