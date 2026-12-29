import { IconChevronRight } from '@celados/glaze/icons'
import { collapsibleStyle } from '@celados/glaze/stylex/collapsible'
import { toSolid } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'

import {
	Collapsible as GlazeCollapsible,
	CollapsiblePanel as GlazeCollapsiblePanel,
	CollapsibleTrigger as GlazeCollapsibleTrigger,
} from '../../src/components/collapsible'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a disclosure built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/collapsible`) and the look
// (`stylex/collapsible`), imported through the package subpaths. The height,
// the chevron's turn and the tints are CSS on UI SDK's attributes, so no
// motion module is needed. The pre-bound `Collapsible` sits beside it;
// tests/storybook/collapsible.spec.ts checks that both behave alike (the
// button, its expanded state and controls, the panel, the keys).

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		width: 360,
	},
	text: { margin: 0 },
})

function ComposedCollapsible(props: { name: string }) {
	const c = collapsibleStyle()
	return (
		<Collapsible {...c.root()}>
			<CollapsibleTrigger {...c.trigger()}>
				<span {...c.label()}>{props.name} details</span>
				<IconChevronRight aria-hidden="true" {...c.chevron()} />
			</CollapsibleTrigger>
			<CollapsiblePanel {...c.panel()}>
				<div {...c.body()}>
					<p {...toSolid(stylex.props(s.text))}>
						{props.name}: three steps ran.
					</p>
				</div>
			</CollapsiblePanel>
		</Collapsible>
	)
}

function PreBoundCollapsible(props: { name: string }) {
	return (
		<GlazeCollapsible>
			<GlazeCollapsibleTrigger label={`${props.name} details`} />
			<GlazeCollapsiblePanel>
				<p {...toSolid(stylex.props(s.text))}>{props.name}: three steps ran.</p>
			</GlazeCollapsiblePanel>
		</GlazeCollapsible>
	)
}

export function CollapsibleComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<ComposedCollapsible name="Composed" />
			<PreBoundCollapsible name="Pre-bound" />
		</div>
	)
}
