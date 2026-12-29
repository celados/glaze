import type { JSX } from '@solidjs/web'
import type { StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

import type { FluidParameters } from '../../.storybook/globals'
import type { ArgValue } from '../../verification/fluid/docs-data/args'

import { fluidFixtureStyles as s } from '../../verification/fluid/fixture.stylex'

/**
 * The review stage of a story that renders a component directly: the fixture's
 * fixed stage with the region at (40, 40) and 24px padding, the geometry the
 * fixture stories share. `data-ready` marks the mount for tests.
 */
export function ReviewStage(props: { children: JSX.Element }) {
	const [ready, setReady] = createSignal(false)
	onSettled(() => {
		setReady(true)
	})
	return (
		<div {...stylex.props(s.stage)}>
			<div data-ready={ready() ? '' : undefined} {...stylex.props(s.region)}>
				{props.children}
			</div>
		</div>
	)
}

/**
 * A review state rendered directly on the review stage. `case` labels it and
 * picks the fixture root (`parameters.fluid`).
 *
 * `args` (with optional `argTypes`) turn the state into a Playground: the
 * Controls panel switches them and `render` reads them.
 */
export function reviewStory<Args extends Record<string, ArgValue> = {}>(
	render: (args: Args) => JSX.Element,
	options: {
		case: string
		mode?: string
		name?: string
		args?: Args
		argTypes?: Record<string, object>
	},
): StoryObj {
	const fluid: FluidParameters = {
		case: options.case,
		mode: options.mode ?? 'default',
	}
	return {
		name: options.name,
		args: options.args,
		argTypes: options.argTypes,
		render: (args) => <ReviewStage>{render(args as Args)}</ReviewStage>,
		parameters: {
			fluid,
			...(options.args && { controls: { disable: false } }),
		},
	}
}
