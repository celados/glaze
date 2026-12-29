import type { JSX } from '@solidjs/web'
import type { StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

/** What a preview may need from its page: modal placement and a portal root. */
export type PreviewContext = {
	placement: 'bottom' | 'center'
	portal: HTMLElement
}

/**
 * Diagnostic switches a preview reads while it is created (`controls` shows the
 * scenario's test controls). A story sets them before its preview mounts.
 */
let flags = new Set<string>()
export const previewFlag = (name: string) => flags.has(name)

const stage = stylex.create({
	// A centered, padded page: the geometry the component previews are laid out for.
	root: {
		minHeight: '100dvh',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		padding: 48,
	},
})

/**
 * The page a component preview renders on. `data-ready` marks the mount for
 * tests.
 */
function PreviewStage(props: { children: JSX.Element }) {
	const [ready, setReady] = createSignal(false)
	onSettled(() => {
		setReady(true)
	})
	return (
		<div data-ready={ready() ? '' : undefined} {...stylex.attrs(stage.root)}>
			{props.children}
		</div>
	)
}

/**
 * One state of a component preview (`stories/previews/*-preview.tsx`) on the
 * preview page. `flags` turns on diagnostic switches ({@link previewFlag});
 * `placement` is the modal placement the preview receives.
 */
export function previewStory<Args extends Record<string, unknown> = never>(
	render: (context: PreviewContext, args: Args) => JSX.Element,
	options: {
		name?: string
		flags?: string[]
		placement?: PreviewContext['placement']
		/** Turns the state into a Playground: Controls switch these. */
		args?: Args
		argTypes?: StoryObj['argTypes']
	} = {},
): StoryObj {
	return {
		name: options.name,
		args: options.args,
		argTypes: options.argTypes,
		parameters: options.args && { controls: { disable: false } },
		render: (args) => {
			flags = new Set(options.flags)
			const preview: PreviewContext = {
				placement: options.placement ?? 'bottom',
				portal: document.getElementById('storybook-root') ?? document.body,
			}
			return <PreviewStage>{render(preview, args as Args)}</PreviewStage>
		},
	}
}
