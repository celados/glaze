import type { JSX } from '@solidjs/web'
import type { StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { Show } from 'solid-js'

import { colors, size } from '../../src/styles/tokens.stylex'
import { reviewStory } from './review-stage'

const styles = stylex.create({
	// FieldGroup's width: a standalone field fills its container.
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 288,
	},
	receipt: {
		display: 'flex',
		gap: 8,
		fontSize: size.caption,
		color: colors.foreground,
		fontVariantNumeric: 'tabular-nums',
	},
	receiptLabel: { color: colors.mutedForeground },
})

/**
 * A Glaze-only review state of a wave 2 input (FF has no counterpart) on the
 * review stage, in a field-wide column. The FF parts it is built from are the
 * component's `Reference*` stories.
 */
export function inputStory(
	component: string,
	mode: string,
	render: () => JSX.Element,
): StoryObj {
	return reviewStory(
		() => <div {...stylex.attrs(styles.column)}>{render()}</div>,
		{ case: component, mode },
	)
}

/**
 * A value the semantic e2e reads as `[data-readout="<name>"]`. Without `label`
 * it is test state and stays hidden: a story shows the component, not test
 * plumbing. With `label` it is a receipt the reader of the story needs too (what
 * a form submitted, the item a menu picked), shown as `<label> <value>`; the
 * readout's text is the value alone.
 */
export function Readout(props: {
	name: string
	label?: string
	children?: JSX.Element
}) {
	return (
		<Show
			when={props.label}
			fallback={
				<output data-readout={props.name} hidden>
					{props.children}
				</output>
			}
		>
			<div {...stylex.attrs(styles.receipt)}>
				<span {...stylex.attrs(styles.receiptLabel)}>{props.label}</span>
				<output data-readout={props.name}>{props.children}</output>
			</div>
		</Show>
	)
}
