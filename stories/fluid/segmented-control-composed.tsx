import { toSolid } from '@celados/glaze/stylex/compose'
import { segmentedControlStyle } from '@celados/glaze/stylex/segmented-control'
import * as stylex from '@stylexjs/stylex'
import {
	SegmentedControl,
	SegmentedControlIndicator,
	SegmentedControlItem,
} from '@ui-sdk/solid/segmented-control'
import { For } from 'solid-js'

import {
	SegmentedControl as GlazeSegmentedControl,
	SegmentedControlItem as GlazeSegmentedControlItem,
} from '../../src/components/segmented-control'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a segmented control built the way an app builds
// its own, from the public layers only
// (docs/ui-sdk-migration/utilisation-layer.md): UI SDK's parts
// (`primitives/segmented-control`) and the look (`stylex/segmented-control`),
// through the package subpaths. The pre-bound one sits beside it;
// tests/storybook/segmented-control.spec.ts checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

const items = [
	{ value: 'day', label: 'Day' },
	{ value: 'week', label: 'Week' },
] as const

export function SegmentedControlComposed() {
	const sc = segmentedControlStyle()
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<SegmentedControl aria-label="Composed" {...sc.root()}>
				<SegmentedControlIndicator {...sc.indicator()} />
				<For each={items}>
					{(item) => (
						<SegmentedControlItem value={item.value} {...sc.item()}>
							<span {...sc.label()}>
								<span aria-hidden="true" {...sc.labelReserve()}>
									{item.label}
								</span>
								<span {...sc.labelText()}>{item.label}</span>
							</span>
						</SegmentedControlItem>
					)}
				</For>
			</SegmentedControl>
			<GlazeSegmentedControl aria-label="Pre-bound">
				<For each={items}>
					{(item) => (
						<GlazeSegmentedControlItem value={item.value} label={item.label} />
					)}
				</For>
			</GlazeSegmentedControl>
		</div>
	)
}
