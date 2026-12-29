import type { StoryObj } from 'storybook-solidjs-vite'

import type { FluidParameters } from '../../.storybook/globals'

import { FluidStage, type FluidCase } from '../previews/fluid-fixture'

/**
 * One review state of a ported Fluid Functionalism component: the fixture
 * scenario `case` in `mode` (verification/fluid/fixture-data*.ts). The toolbar
 * themes it (.storybook/preview.tsx).
 */
export function fluidStory(
	fluidCase: FluidCase,
	mode = 'default',
	options: { name?: string } = {},
): StoryObj {
	const fluid: FluidParameters = {
		case: fluidCase,
		mode,
	}
	return {
		name: options.name,
		// `unmount` adds a control that removes the case (cleanup checks in
		// e2e: `args=unmount:!true`).
		args: { unmount: false },
		render: (args) => (
			<FluidStage
				case={fluidCase}
				mode={mode}
				fixture
				unmount={(args as { unmount?: boolean }).unmount === true}
			/>
		),
		parameters: { fluid },
	}
}
