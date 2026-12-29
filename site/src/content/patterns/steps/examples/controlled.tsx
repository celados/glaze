import { Button } from '@celados/glaze/button'
import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Steps } from '~/patterns/blocks/steps'

import { setupCompleted, setupSteps } from './data'

const s = stylex.create({
	box: { width: 480, display: 'flex', flexDirection: 'column', gap: 16 },
	caption: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
})

/** The app holds the step: `step` and `onStepChange`, and a button outside. */
export default function Controlled() {
	const [step, setStep] = createSignal(0)
	return (
		<div {...stylex.props(s.box)}>
			<div>
				<Button
					variant="secondary"
					label="Go to step 2"
					onClick={() => {
						setStep(1)
					}}
				/>
			</div>
			<Steps
				items={setupSteps}
				completed={setupCompleted}
				step={step()}
				onStepChange={setStep}
				linear
			/>
			<p {...stylex.props(s.caption)}>
				{step() === setupSteps.length
					? 'Complete'
					: `On step ${step() + 1} of ${setupSteps.length}`}
			</p>
		</div>
	)
}
