import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { IconLayoutGrid, IconMenu } from '../../src/components/icons'
import {
	createSegmentedControlController,
	SegmentedControl,
	SegmentedControlItem,
} from '../../src/components/segmented-control'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// SegmentedControl on UI SDK
// (docs/ui-sdk-migration/components/segmented-control.md): each case is one
// of UI SDK's documented states with Glaze's look.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** Three options, a default, the value mirrored. */
export function SegmentedControlDefault() {
	const [value, setValue] = createSignal<string | null>('week')
	return (
		<div {...stylex.attrs(s.column)}>
			<SegmentedControl
				aria-label="Range"
				value={value()}
				onValueChange={(next) => setValue(next)}
			>
				<SegmentedControlItem value="day" label="Day" />
				<SegmentedControlItem value="week" label="Week" />
				<SegmentedControlItem value="month" label="Month" />
			</SegmentedControl>
			<Readout name="value">{value() ?? 'none'}</Readout>
		</div>
	)
}

/** Glyphs beside the labels. */
export function SegmentedControlIcons() {
	return (
		<SegmentedControl aria-label="View" defaultValue="list">
			<SegmentedControlItem value="list" label="List" icon={IconMenu} />
			<SegmentedControlItem value="grid" label="Grid" icon={IconLayoutGrid} />
		</SegmentedControl>
	)
}

/** A disabled item the arrows skip, and a disabled control. */
export function SegmentedControlDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<SegmentedControl aria-label="Plan" defaultValue="free">
				<SegmentedControlItem value="free" label="Free" />
				<SegmentedControlItem value="team" label="Team" disabled />
				<SegmentedControlItem value="business" label="Business" />
			</SegmentedControl>
			<SegmentedControl aria-label="Locked" disabled defaultValue="on">
				<SegmentedControlItem value="on" label="On" />
				<SegmentedControlItem value="off" label="Off" />
			</SegmentedControl>
		</div>
	)
}

/** `orientation="vertical"`: a column. */
export function SegmentedControlVertical() {
	return (
		<SegmentedControl
			aria-label="Density"
			orientation="vertical"
			defaultValue="comfortable"
		>
			<SegmentedControlItem value="compact" label="Compact" />
			<SegmentedControlItem value="comfortable" label="Comfortable" />
		</SegmentedControl>
	)
}

/** A native form: `name` submits the checked value; Reset restores. */
export function SegmentedControlForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<form
			{...stylex.attrs(s.column)}
			onSubmit={(event) => {
				event.preventDefault()
				const entries = [...new FormData(event.currentTarget)].map(
					([name, value]) => `${name}=${String(value)}`,
				)
				setSubmitted(entries.join('&') || 'nothing')
			}}
		>
			<SegmentedControl aria-label="Units" name="units" defaultValue="metric">
				<SegmentedControlItem value="metric" label="Metric" />
				<SegmentedControlItem value="imperial" label="Imperial" />
			</SegmentedControl>
			<div {...stylex.attrs(s.row)}>
				<button type="submit" {...button({ variant: 'primary' })}>
					Save units
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</form>
	)
}

/** A controller checks an item from outside; the pill follows. */
export function SegmentedControlController() {
	const view = createSegmentedControlController()
	const [value, setValue] = createSignal<string | null>('list')
	return (
		<div {...stylex.attrs(s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => view.setValue('board')}
			>
				Show board
			</button>
			<SegmentedControl
				aria-label="Layout"
				controller={view}
				value={value()}
				onValueChange={(next) => setValue(next)}
			>
				<SegmentedControlItem value="list" label="List" />
				<SegmentedControlItem value="board" label="Board" />
			</SegmentedControl>
			<Readout name="value">{value() ?? 'none'}</Readout>
		</div>
	)
}

/**
 * Phone-width overflow handling: `overflow="wrap"` tightens item padding and
 * allows multi-line labels; `overflow="scroll"` keeps single-line items and
 * scrolls horizontally with the platform scrollbar hidden.
 */
export function SegmentedControlNarrow() {
	return (
		<div data-testid="segmented-narrow" {...stylex.attrs(s.column)}>
			<div data-case="wrap-compact" style={{ width: '320px' }}>
				<SegmentedControl
					aria-label="Scenario"
					size="compact"
					overflow="wrap"
					defaultValue="balanced"
				>
					<SegmentedControlItem value="fast" label="Fastest" />
					<SegmentedControlItem value="balanced" label="Balanced" />
					<SegmentedControlItem value="shortest" label="Shortest" />
					<SegmentedControlItem value="twoway" label="Round trip" />
				</SegmentedControl>
			</div>
			<div data-case="wrap-long" style={{ width: '260px' }}>
				<SegmentedControl
					aria-label="Delivery window"
					overflow="wrap"
					defaultValue="morning"
				>
					<SegmentedControlItem value="morning" label="Morning window" />
					<SegmentedControlItem value="afternoon" label="Afternoon rush" />
					<SegmentedControlItem value="overnight" label="Overnight freight" />
				</SegmentedControl>
			</div>
			<div data-case="scroll" style={{ width: '260px' }}>
				<SegmentedControl
					aria-label="Region"
					overflow="scroll"
					defaultValue="us-east"
				>
					<SegmentedControlItem value="us-west" label="US West" />
					<SegmentedControlItem value="us-east" label="US East" />
					<SegmentedControlItem value="eu-central" label="EU Central" />
					<SegmentedControlItem value="ap-south" label="AP South" />
					<SegmentedControlItem value="ap-northeast" label="AP Northeast" />
				</SegmentedControl>
			</div>
		</div>
	)
}
