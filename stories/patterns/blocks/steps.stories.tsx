import type { JSX } from '@solidjs/web'
import type { Meta } from 'storybook-solidjs-vite'

import { Button } from '@celados/glaze/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Steps } from '../../../patterns/blocks/steps'
import ControlledExample from '../../../site/src/content/patterns/steps/examples/controlled'
import {
	setupCompleted,
	setupSteps,
} from '../../../site/src/content/patterns/steps/examples/data'
import { previewStory } from '../../previews/preview-story'

// The stories of the deleted Fluid/Steps (0b602f58^), rebuilt on the pattern
// (patterns/blocks/steps): First, Second, Complete and Vertical are the linear
// setup flow at each state, Disabled Step is the non-linear list with a step
// that cannot be pressed, and Controlled replaces the Ark root-provider story
// with a step the app holds. The site's page uses the same data
// (site/src/content/patterns/steps).
const meta = { title: 'Patterns/Blocks/Steps' } satisfies Meta

export default meta

const s = stylex.create({
	box: { width: 480 },
	panel: { display: 'flex', flexDirection: 'column', gap: 8 },
})

function Box(props: { children: JSX.Element }) {
	return <div {...stylex.attrs(s.box)}>{props.children}</div>
}

const linear = (defaultStep: number, orientation?: 'vertical') =>
	previewStory(() => (
		<Box>
			<Steps
				items={setupSteps}
				completed={setupCompleted}
				defaultStep={defaultStep}
				orientation={orientation}
				linear
				progress
			/>
		</Box>
	))

/** A linear flow on its first step: Back is disabled. */
export const First = linear(0)
/** The second step: the first is complete (the ink disc). */
export const Second = linear(1)
/** Every step complete: the completed content, a full track, Next disabled. */
export const Complete = linear(setupSteps.length)
/** The list in a column beside the content. */
export const Vertical = linear(0, 'vertical')

/**
 * A non-linear flow: every step is a button, but Invite is disabled (dimmed to
 * half, out of the tab order, no pointer input).
 */
export const DisabledStep = previewStory(() => (
	<Box>
		<Steps
			items={setupSteps.map(({ label }, index) => ({
				label,
				disabled: index === 2,
			}))}
			defaultStep={1}
			controls={false}
		/>
	</Box>
))

/** The app holds the step (`step`, `onStepChange`) and moves it from outside. */
export const Controlled = previewStory(() => <ControlledExample />)

/**
 * No Back or Next: each step's own Continue moves the step the app holds, so
 * the panel holding focus hides and focus moves to the new step's panel.
 */
export const ContinueInPanel = previewStory(() => {
	const [step, setStep] = createSignal(0)
	return (
		<Box>
			<Steps
				items={setupSteps.map(({ label, content }) => ({
					label,
					get content() {
						return (
							<div {...stylex.attrs(s.panel)}>
								{content}
								<div>
									<Button
										variant="primary"
										label="Continue"
										onClick={() => {
											setStep((value) => value + 1)
										}}
									/>
								</div>
							</div>
						)
					},
				}))}
				completed={setupCompleted}
				step={step()}
				onStepChange={setStep}
				controls={false}
				linear
			/>
		</Box>
	)
})
