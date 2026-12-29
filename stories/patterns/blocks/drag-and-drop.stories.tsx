import type { JSX } from '@solidjs/web'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

import {
	DragAndDropBoard,
	DragAndDropList,
	DragAndDropTree,
	DragAndDropVisuals,
} from '../../../patterns/blocks/drag-and-drop'
import { colors, font, size } from '../../../src/styles/tokens.stylex'

// Drag and drop as an application composes it: UI SDK's drag-and-drop
// behaviors (createReorder, createTransfer, createTreeReorder) for what moves,
// the keyboard path and the announcements; @celados/glaze/stylex/dnd and
// motion/dnd for every visual state. Guide: skills/glaze/references/drag-and-drop.md.

const s = stylex.create({
	stage: {
		boxSizing: 'border-box',
		minHeight: '100dvh',
		padding: 32,
		display: 'flex',
		justifyContent: 'center',
		alignItems: 'flex-start',
		backgroundColor: colors.background,
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.text,
	},
})

/** The story page; `data-ready` marks the mount for the e2e (tests/storybook). */
function Stage(props: { children: JSX.Element }) {
	const [ready, setReady] = createSignal(false)
	onSettled(() => {
		setReady(true)
	})
	return (
		<div data-ready={ready() ? '' : undefined} {...stylex.attrs(s.stage)}>
			{props.children}
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Drag and drop' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/**
 * Every visual at rest: indicator edges and terminals, outline, targets,
 * source, handle, previews.
 */
export const Visuals: Story = {
	render: () => (
		<Stage>
			<DragAndDropVisuals />
		</Stage>
	),
}

/**
 * Reorder from the drag handle (or Space and the arrows on it); each row's Move
 * menu does the same moves.
 */
export const List: Story = {
	render: () => (
		<Stage>
			<DragAndDropList />
		</Stage>
	),
}

/**
 * Cards within and between columns, columns by their header; card and column
 * Move menus.
 */
export const Board: Story = {
	render: () => (
		<Stage>
			<DragAndDropBoard />
		</Stage>
	),
}

/**
 * Reorder and nest rows with their children: up and down to move, sideways to
 * change the level; drafts take no children.
 */
export const Tree: Story = {
	render: () => (
		<Stage>
			<DragAndDropTree />
		</Stage>
	),
}
