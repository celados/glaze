import type { Meta } from 'storybook-solidjs-vite'

import { Button } from '@celados/glaze/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled, Show } from 'solid-js'

import {
	createTour,
	Tour,
	type TourStatus,
	type TourStep,
} from '../../../patterns/blocks/tour'
import { Readout } from '../../fluid/input-story'
import { previewStory } from '../../previews/preview-story'

// The tour restored from the deleted Fluid/Tour stories (0b602f58^), one story
// per old one: closed, each kind of step, the last step, and the controls the
// e2e drives (tests/storybook/tour*.spec.ts). FF has no tour: the step card is
// the Popover's panel, the scrim and ✕ are the dialog's, the dots are
// CarouselDots' bars and the actions are Buttons.
const meta = { title: 'Patterns/Blocks/Tour' } satisfies Meta

export default meta

const layout = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: 520 },
	row: { display: 'flex', alignItems: 'center', gap: 8 },
})

type SceneProps = {
	/** Start at this step on mount. */
	startAt?: 'intro' | 'create' | 'share'
	/** Launcher row extras and the status readout (what the e2e drives). */
	controls?: boolean
}

const steps: TourStep[] = [
	{
		id: 'intro',
		title: 'Welcome to your workspace',
		description:
			'A quick look at where things live. It takes three steps; skip it any time.',
	},
	{
		id: 'create',
		target: () => document.getElementById('tour-target'),
		title: 'Create',
		description: 'Start a project from here. Templates are one click away.',
	},
	{
		id: 'share',
		target: () => document.getElementById('tour-share'),
		align: 'end',
		title: 'Share',
		description: 'Invite people to the project once it is ready.',
	},
]

function Scene(props: SceneProps) {
	const [mounted, setMounted] = createSignal(true)
	return (
		<div {...stylex.props(layout.column)}>
			<Show when={props.controls}>
				<div {...stylex.props(layout.row)}>
					<Button
						variant="tertiary"
						label={mounted() ? 'Unmount tour' : 'Mount tour'}
						onClick={() => {
							setMounted(!mounted())
						}}
					/>
				</div>
			</Show>
			<Show when={mounted()}>
				<Session {...props} />
			</Show>
		</div>
	)
}

function Session(props: SceneProps) {
	const [status, setStatus] = createSignal<TourStatus>('idle')
	const [targetPresent, setTargetPresent] = createSignal(true)
	const tour = createTour({
		steps,
		onStatusChange: (next) => {
			setStatus(next)
		},
	})
	onSettled(() => {
		if (props.startAt) tour.start({ step: props.startAt })
	})
	return (
		<>
			<div {...stylex.props(layout.row)}>
				<Button
					label="Start tour"
					onClick={(event) => {
						tour.start({ returnFocus: event.currentTarget })
					}}
				/>
				<Show when={targetPresent()}>
					<Button id="tour-target" variant="secondary" label="Create project" />
				</Show>
				<Button id="tour-share" variant="tertiary" label="Share" />
			</div>
			<Show when={props.controls}>
				<div {...stylex.props(layout.row)}>
					<Button
						variant="tertiary"
						label={targetPresent() ? 'Remove target' : 'Restore target'}
						onClick={() => {
							setTargetPresent(!targetPresent())
						}}
					/>
					<Readout name="tour-status" label="Tour">
						{status()}
					</Readout>
				</div>
			</Show>
			<Tour tour={tour} />
		</>
	)
}

/** Closed: Start tour opens the first step. */
export const Default = previewStory(() => <Scene />)
/** A dialog step (no target): the card centers over the scrim. */
export const DialogStep = previewStory(() => <Scene startAt="intro" />)
/**
 * A target step: the target shows through the scrim, ringed by a hairline,
 * and the card sits beside it.
 */
export const TargetStep = previewStory(() => <Scene startAt="create" />)
/** The last step: Finish completes the tour. */
export const LastStep = previewStory(() => <Scene startAt="share" />)
/**
 * Launcher, target removal, unmount and the status readout (what the e2e
 * drives).
 */
export const Controls = previewStory(() => <Scene controls />)

function TargetToDialogScene() {
	let search: HTMLElement | undefined
	const tour = createTour({
		steps: [
			{
				id: 'search',
				target: () => search,
				side: 'right',
				title: 'Search',
				description: 'Find any file, person or setting from here.',
			},
			{
				id: 'done',
				title: 'You are set',
				description: 'Start the tour again from Help whenever you need it.',
			},
		],
	})
	return (
		<div {...stylex.props(layout.row)}>
			<Button
				label="Start tour"
				onClick={(event) => {
					tour.start({ returnFocus: event.currentTarget })
				}}
			/>
			<Button
				id="tour-search"
				ref={(element) => (search = element)}
				variant="tertiary"
				label="Search"
			/>
			<Tour tour={tour} />
		</div>
	)
}

/** A target step whose Next advances to a closing dialog step. */
export const TargetToDialog = previewStory(() => <TargetToDialogScene />)
