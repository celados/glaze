import { timelineStyle } from '@celados/glaze/stylex/timeline'
import * as stylex from '@stylexjs/stylex'
import {
	Timeline,
	TimelineConnector,
	TimelineItem,
	TimelineMarker,
	TimelineTitle,
	type TimelineStatus,
} from '@ui-sdk/solid/timeline'
import { For } from 'solid-js'

import { IconCheck } from '../../src/components/icons'
import {
	Timeline as GlazeTimeline,
	TimelineItem as GlazeTimelineItem,
} from '../../src/components/timeline'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a step indicator built the way an app builds its
// own, from the public layers only
// (docs/ui-sdk-migration/utilisation-layer.md): UI SDK's parts
// (`primitives/timeline`) and the look (`stylex/timeline`), through the
// package subpaths. The pre-bound one sits beside it;
// tests/storybook/timeline.spec.ts checks that both look alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	wide: { width: 480, maxWidth: '100%' },
})

const steps: { label: string; status: TimelineStatus }[] = [
	{ label: 'Account', status: 'complete' },
	{ label: 'Team', status: 'current' },
	{ label: 'Billing', status: 'upcoming' },
]

export function TimelineComposed() {
	const t = timelineStyle()
	return (
		<div {...stylex.props(s.column, s.wide)}>
			<Timeline aria-label="Composed" orientation="horizontal" {...t.root()}>
				<For each={steps}>
					{(step) => (
						<TimelineItem status={step.status} {...t.item()}>
							<TimelineMarker {...t.marker()}>
								<IconCheck {...t.tick()} />
							</TimelineMarker>
							<TimelineConnector {...t.connector()} />
							<TimelineTitle {...t.title()}>{step.label}</TimelineTitle>
						</TimelineItem>
					)}
				</For>
			</Timeline>
			<GlazeTimeline aria-label="Pre-bound" orientation="horizontal">
				<For each={steps}>
					{(step) => (
						<GlazeTimelineItem label={step.label} status={step.status} />
					)}
				</For>
			</GlazeTimeline>
		</div>
	)
}
