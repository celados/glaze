import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import {
	ExpandableButton,
	ExpandableChip,
} from '../../patterns/effects/expandable-control'
import { ExpandingArrowButton } from '../../patterns/effects/expanding-arrow-button'
import { HoldActionButton } from '../../patterns/effects/hold-action-button'
import { SlideActionButton } from '../../patterns/effects/slide-action-button'
import { IconBell, IconX } from '../../src/components/icons'
import { actionControlsPreviewStyles as s } from './action-controls-preview.stylex'
import { DemoColumn } from './demo-column'
export function ExpandingArrowButtonPreview(props: { width?: number }) {
	return (
		<div {...stylex.attrs(s.row)}>
			<DemoColumn width={props.width}>
				<ExpandingArrowButton>Book a demo</ExpandingArrowButton>
			</DemoColumn>
		</div>
	)
}
export function HoldActionButtonPreview(props: { width?: number }) {
	const [confirmed, setConfirmed] = createSignal(false)
	let timer: number | undefined
	const complete = () => {
		setConfirmed(true)
		clearTimeout(timer)
		timer = window.setTimeout(() => setConfirmed(false), 1800)
	}
	onCleanup(() => clearTimeout(timer))
	return (
		<div {...stylex.attrs(s.hold)}>
			<DemoColumn width={props.width}>
				<HoldActionButton onHoldComplete={complete}>
					Hold for vertical fill
				</HoldActionButton>
			</DemoColumn>
			<DemoColumn width={props.width}>
				<HoldActionButton type="horizontal" onHoldComplete={complete}>
					Hold for horizontal fill
				</HoldActionButton>
			</DemoColumn>
			<p {...stylex.attrs(s.notice)} aria-live="polite">
				{confirmed() ? 'Action confirmed' : 'Release early to cancel'}
			</p>
		</div>
	)
}
export function SlideActionButtonPreview(props: { width?: number }) {
	const [continued, setContinued] = createSignal(false)
	let timer: number | undefined
	onCleanup(() => clearTimeout(timer))
	return (
		<div {...stylex.attrs(s.slide)}>
			<DemoColumn width={props.width}>
				<SlideActionButton
					completeLabel="Ready"
					onComplete={() => {
						setContinued(true)
						clearTimeout(timer)
						timer = window.setTimeout(() => setContinued(false), 1800)
					}}
				>
					Slide to continue
				</SlideActionButton>
			</DemoColumn>
			<p {...stylex.attrs(s.notice)} aria-live="polite">
				{continued() ? 'Action completed' : 'Drag the arrow to the end'}
			</p>
		</div>
	)
}
export function ExpandableControlPreview() {
	return (
		<div {...stylex.attrs(s.expandable)}>
			<div {...stylex.attrs(s.controls)}>
				<ExpandableButton
					icon={<IconBell {...stylex.attrs(s.icon)} />}
					label="Notifications"
				/>
			</div>
			<div {...stylex.attrs(s.controls)}>
				<ExpandableChip
					label="React"
					actionIcon={<IconX {...stylex.attrs(s.actionIcon)} />}
					actionLabel="Remove React"
				/>
			</div>
		</div>
	)
}
