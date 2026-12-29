import source0 from '~/patterns/blocks/steps?pattern'

import type { DocPageData } from '../../types'

import Controlled from './examples/controlled'
import controlledCode from './examples/controlled.tsx?code'
import Linear from './examples/linear'
import linearCode from './examples/linear.tsx?code'
import NonLinear from './examples/non-linear'
import nonLinearCode from './examples/non-linear.tsx?code'
import Vertical from './examples/vertical'
import verticalCode from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro: `A pattern, not a library component: UI SDK has no stepper, and every wizard wants its own steps, validation and wording, so you copy it and change it. The steps are an ordered list whose current step carries \`aria-current="step"\`, not a tab list: a wizard's steps are a process walked in order, not views picked freely. Back and Next are Glaze Buttons, a pressable step is UI SDK's Button, and the track is UI SDK's Progress.`,
	sections: [
		{
			title: 'Linear',
			text: '`linear`: only Back and Next move, and the steps are a read-only list with no hover and no tab stop. Next on the last step completes the flow: every disc fills, `completed` shows and Next turns disabled. `progress` adds the 4px track.',
			example: { Component: Linear, code: linearCode },
		},
		{
			title: 'Non-linear',
			text: 'Without `linear` every step is a button that jumps to it: Tab reaches each one, Enter or Space presses it. A `disabled` step dims to half and leaves the tab order, but Back and Next still pass through it.',
			example: { Component: NonLinear, code: nonLinearCode },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` puts the list in a column beside the content; the connectors run down under the discs.',
			example: { Component: Vertical, code: verticalCode },
		},
		{
			title: 'Controlled',
			text: '`step` and `onStepChange` hand the step to the app, which can move it from anywhere. `items.length` is the completed state.',
			example: { Component: Controlled, code: controlledCode },
		},
	],
	design: `- The disc borrows the Button's fills: an upcoming step is the tertiary ring on a muted number, the current one the brand ring with a semibold label, a complete one the primary ink disc. Discs and connectors change over 160ms; a pressable step's hover fill and label over 80ms.
- A step not yet reached keeps the muted label at full opacity; only a disabled step is dimmed (FF Button's 50%, no pointer input).
- Every step's content stays mounted and only the current one shows, so a field keeps what was typed in it when the reader goes back.
- Back and Next stay focusable when they turn disabled at either end (\`aria-disabled\`), so pressing Enter on Next through to the end never drops focus to the page.
- When the step moves while focus is inside the panel it hides (a Continue of your own inside the content, with \`controls={false}\`), focus moves to the new step's panel, or to the completed content.
- A hidden status line announces the step reached ("Step 2 of 3: Workspace", "All steps complete"); a complete step's name ends in ", completed".
- The track fills to the share of steps complete over 240ms on FF's ease-out curve.`,
	api: [
		{
			name: 'Steps',
			description:
				'The root forwards native attributes and handlers (`id`, `data-*`, `aria-*`, `style`) to its `<div>`.',
			props: [
				{
					name: 'items',
					type: 'StepsItem[]',
					description: 'The steps, in order: `{ label, content?, disabled? }`.',
				},
				{
					name: 'step',
					type: 'number',
					description:
						'The current step, controlled. `items.length` is the completed state.',
				},
				{
					name: 'defaultStep',
					type: 'number',
					default: '0',
					description: 'The step to start on, uncontrolled.',
				},
				{
					name: 'onStepChange',
					type: '(step: number) => void',
					description:
						'Called with the index Back, Next or a pressed step asks for.',
				},
				{
					name: 'linear',
					type: 'boolean',
					default: 'false',
					description:
						'Only Back and Next move; the steps are a read-only list.',
				},
				{
					name: 'orientation',
					type: "'horizontal' | 'vertical'",
					default: "'horizontal'",
					description: 'A row above the content, or a column beside it.',
				},
				{
					name: 'completed',
					type: 'JSX.Element',
					description: 'Shown once every step is complete.',
				},
				{
					name: 'progress',
					type: 'boolean',
					default: 'false',
					description: 'A track filled to the share of steps complete.',
				},
				{
					name: 'controls',
					type: 'boolean',
					default: 'true',
					description: 'The Back and Next buttons.',
				},
				{
					name: 'prevLabel / nextLabel',
					type: 'string',
					default: "'Back' / 'Next'",
					description: 'The buttons’ labels.',
				},
				{
					name: 'label',
					type: 'string',
					default: "'Steps'",
					description: 'Names the list of steps for screen readers.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleXStyles',
					description: 'StyleX overrides on the root, composed last.',
				},
			],
		},
	],
	source: source0,
}

export default page
