import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/timeline'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { TimelineStyleOptions } from '../stylex/timeline'

import { withStyleX } from '../stylex/compose'
import { timelineStyle } from '../stylex/timeline'
import { IconCheck } from './icons'

// Timeline on UI SDK (docs/ui-sdk-migration/components/timeline.md): an
// activity list, a changelog, or the steps of a process (`status`). UI SDK
// owns the list (or feed) semantics, each event's name and description, the
// current step's `aria-current="step"`, the roving tab stop and the arrows;
// Glaze draws the markers, connectors and text. Built from public layers
// only: `primitives/timeline` and `stylex/timeline`.

type TimelineOwn = {
	/** Pins the timeline to one density step; omitted, it follows the size theme. */
	size?: TimelineStyleOptions['size']
	/**
	 * The accent of complete and current steps: a status, `'gray'` (ink) or an
	 * imported brand bundle. Omitted, it follows the region's brand.
	 */
	color?: TimelineStyleOptions['color']
	/** Radix's high contrast: step 12 for the accent. */
	highContrast?: boolean
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Timeline` props verbatim (docs: `@ui-sdk/solid`
 * `components/timeline.md`): `orientation`, `loop`, `feed`, `busy`,
 * `controller`, `render`, `children` (the `TimelineItem`s) and the `<div>`'s
 * attributes. Name it with `aria-label`. Steps of a process run horizontally
 * (`orientation="horizontal"`), an activity list vertically.
 */
export type TimelineProps = Omit<
	ComponentProps<typeof Sdk.Timeline>,
	keyof TimelineOwn
> &
	TimelineOwn

const own = ['size', 'color', 'highContrast', 'styles'] as const

/** A list of events, or the steps of a process, on UI SDK's Timeline. */
export function Timeline(props: TimelineProps) {
	return (
		<Sdk.Timeline
			{...omit(props, ...own, 'class', 'style')}
			{...withStyleX(
				() =>
					timelineStyle({
						size: props.size,
						color: props.color,
						highContrast: props.highContrast,
					}).root(props.styles),
				props,
			)}
		/>
	)
}

type TimelineItemOwn = {
	/** The event's name, shown as its title; it names the list item. */
	label: string
	/** When it happened, as shown ("2:32 PM"). */
	time?: string
	/** The machine-readable date of `time` (`2026-11-10T14:32`). */
	datetime?: string
	/** More about the event, muted; it describes the list item. */
	description?: string
	/** A glyph in the marker, in place of a complete step's tick. */
	icon?: IconComponent
	/** StyleX overrides for the item, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `TimelineItem` props verbatim (`value`, `status`: `"complete"`,
 * `"current"` or `"upcoming"`, `render`, the `<div>`'s attributes). Glaze adds
 * the event's data and renders the marker, connector, title, time and
 * description; `children` is withheld: free-form events use
 * `@ui-sdk/solid/timeline` directly.
 */
export type TimelineItemProps = Omit<
	ComponentProps<typeof Sdk.TimelineItem>,
	keyof TimelineItemOwn | 'children'
> &
	TimelineItemOwn

/** One event: its marker, the connector to the next, and its text. */
export function TimelineItem(props: TimelineItemProps) {
	const t = timelineStyle()
	const Icon = dynamic(() => props.icon)
	return (
		<Sdk.TimelineItem
			{...omit(
				props,
				'styles',
				'label',
				'time',
				'datetime',
				'description',
				'icon',
				'class',
				'style',
			)}
			{...withStyleX(() => t.item(props.styles), props)}
		>
			<Sdk.TimelineMarker {...t.marker()}>
				<Show when={props.icon} fallback={<IconCheck {...t.tick()} />}>
					<Icon {...t.glyph()} />
				</Show>
			</Sdk.TimelineMarker>
			<Sdk.TimelineConnector {...t.connector()} />
			<Sdk.TimelineTitle {...t.title()}>{props.label}</Sdk.TimelineTitle>
			<Show when={props.time}>
				<Sdk.TimelineTime datetime={props.datetime} {...t.time()}>
					{props.time}
				</Sdk.TimelineTime>
			</Show>
			<Show when={props.description}>
				<Sdk.TimelineDescription {...t.description()}>
					{props.description}
				</Sdk.TimelineDescription>
			</Show>
		</Sdk.TimelineItem>
	)
}

export { createTimelineController } from '@ui-sdk/solid/timeline'
export type {
	TimelineController,
	TimelineOrientation,
	TimelineState,
	TimelineStatus,
} from '@ui-sdk/solid/timeline'
