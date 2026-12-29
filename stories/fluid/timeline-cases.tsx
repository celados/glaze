import type { TimelineStatus } from '@ui-sdk/solid/timeline'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import {
	IconGitPullRequest,
	IconPackageCheck,
	IconRocket,
} from '../../src/components/icons'
import {
	createTimelineController,
	Timeline,
	TimelineItem,
} from '../../src/components/timeline'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'

// Timeline on UI SDK (docs/ui-sdk-migration/components/timeline.md): each case
// is one of UI SDK's documented states with Glaze's look. The old Steps
// scenarios (a step indicator: complete, current, upcoming; vertical or
// horizontal) are Timelines with a `status` per item.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	narrow: { maxWidth: 420 },
	wide: { width: 560, maxWidth: '100%' },
})

const activity = [
	{
		label: 'Deployed to production',
		datetime: '2026-11-10T14:32',
		time: 'Today, 2:32 PM',
		description: 'Version 2.4.1 is live in every region.',
	},
	{
		label: 'Checks passed',
		datetime: '2026-11-10T14:20',
		time: 'Today, 2:20 PM',
		description: '312 tests and the bundle size budget.',
	},
	{
		label: 'Pull request merged',
		datetime: '2026-11-10T13:58',
		time: 'Today, 1:58 PM',
		description: 'Ada merged Cache search results into main.',
	},
]

/** An activity list: dated events, newest first, no status. */
export function TimelineActivity() {
	return (
		<div {...stylex.attrs(s.narrow)}>
			<Timeline aria-label="Activity">
				<For each={activity}>{(event) => <TimelineItem {...event} />}</For>
			</Timeline>
		</div>
	)
}

/** The app's glyphs in the markers. */
export function TimelineIcons() {
	return (
		<div {...stylex.attrs(s.narrow)}>
			<Timeline aria-label="Release">
				<TimelineItem
					label="Released"
					time="Nov 10"
					icon={IconRocket}
					status="complete"
				/>
				<TimelineItem
					label="Packaged"
					time="Nov 9"
					icon={IconPackageCheck}
					status="complete"
				/>
				<TimelineItem
					label="Merged"
					time="Nov 8"
					icon={IconGitPullRequest}
					status="complete"
				/>
			</Timeline>
		</div>
	)
}

const checkout = ['Cart', 'Shipping', 'Payment', 'Review'] as const

const statusAt = (index: number, step: number): TimelineStatus =>
	index < step ? 'complete' : index === step ? 'current' : 'upcoming'

/** Steps of a process in a row: one per `step` (0 first, 4 all complete). */
export function TimelineSteps(props: { step: number; label?: string }) {
	return (
		<div {...stylex.attrs(s.wide)}>
			<Timeline
				aria-label={props.label ?? 'Checkout'}
				orientation="horizontal"
				loop={false}
			>
				<For each={checkout}>
					{(name, index) => (
						<TimelineItem
							value={name.toLowerCase()}
							label={name}
							status={statusAt(index(), props.step)}
						/>
					)}
				</For>
			</Timeline>
		</div>
	)
}

/** The three step indicators: at the start, midway, all complete. */
export function TimelineStepsStates() {
	return (
		<div {...stylex.attrs(s.column)}>
			<TimelineSteps step={0} label="First step" />
			<TimelineSteps step={2} label="Third step" />
			<TimelineSteps step={4} label="Done" />
		</div>
	)
}

const order = [
	{
		value: 'placed',
		label: 'Order placed',
		datetime: '2026-11-01',
		time: 'Nov 1',
		description: 'We received your order.',
		status: 'complete',
	},
	{
		value: 'packed',
		label: 'Packed',
		datetime: '2026-11-02',
		time: 'Nov 2',
		description: 'Your items left the shelf.',
		status: 'complete',
	},
	{
		value: 'shipped',
		label: 'Shipped, in progress',
		datetime: '2026-11-03',
		time: 'Nov 3',
		description: 'On its way with the carrier.',
		status: 'current',
	},
	{
		value: 'delivered',
		label: 'Delivered',
		datetime: '2026-11-05',
		time: 'Nov 5',
		description: 'Expected by Thursday.',
		status: 'upcoming',
	},
] as const

/**
 * Steps in a column with a controller: Tab lands on the current step, and the
 * button moves focus back to it.
 */
export function TimelineOrderStatus() {
	const timeline = createTimelineController()
	return (
		<div {...stylex.attrs(s.column, s.narrow)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => timeline.focus('shipped')}
			>
				Go to current step
			</button>
			<Timeline aria-label="Order status" controller={timeline}>
				<For each={order}>{(step) => <TimelineItem {...step} />}</For>
			</Timeline>
		</div>
	)
}

/** Right to left: the row runs from the right, and the arrows swap. */
export function TimelineRtl() {
	return (
		<div dir="rtl">
			<TimelineSteps step={1} label="Checkout, right to left" />
		</div>
	)
}

/** Toned: a status accent, and the ink. */
export function TimelineToned() {
	return (
		<div {...stylex.attrs(s.column, s.wide)}>
			<Timeline aria-label="Success" orientation="horizontal" color="success">
				<TimelineItem label="Built" status="complete" />
				<TimelineItem label="Tested" status="current" />
				<TimelineItem label="Shipped" status="upcoming" />
			</Timeline>
			<Timeline aria-label="Ink" orientation="horizontal" color="gray">
				<TimelineItem label="Drafted" status="complete" />
				<TimelineItem label="Reviewed" status="current" />
				<TimelineItem label="Published" status="upcoming" />
			</Timeline>
		</div>
	)
}
