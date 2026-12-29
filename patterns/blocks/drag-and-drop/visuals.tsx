import type { JSX } from '@solidjs/web'

import { IconGripVertical } from '@celados/glaze/icons'
import { buttonStyle } from '@celados/glaze/stylex/button'
import {
	dragHandle,
	dragPreview,
	dragSource,
	dropIndicator,
	dropOutline,
	dropTarget,
	type DropEdge,
} from '@celados/glaze/stylex/dnd'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

// Every visual state at rest, side by side: the review sheet for light/dark and
// brand themes. The interactive patterns exercise the same styles under a drag;
// the indicator lines and outlines are for drags of your own (bindDrag), since
// UI SDK's reorder and transfer move the item itself.

const s = stylex.create({
	sheet: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
		gap: 32,
		width: '100%',
		maxWidth: 1040,
	},
	cell: { display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 },
	caption: { color: colors.mutedForeground, fontSize: size.caption },
	stack: { display: 'flex', flexDirection: 'column', gap: 8 },
	row: { display: 'flex', gap: 16 },
	item: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		minHeight: 36,
		paddingInline: 8,
		borderRadius: shape.item,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	tile: {
		position: 'relative',
		flex: 1,
		height: 64,
		borderRadius: shape.item,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		padding: 8,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	card: {
		padding: 10,
		borderRadius: shape.item,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	previewCard: { width: 200, padding: 10 },
})

function Cell(props: { title: string; children: JSX.Element }) {
	return (
		<section aria-label={props.title} {...stylex.attrs(s.cell)}>
			<div {...stylex.attrs(s.caption)}>{props.title}</div>
			{props.children}
		</section>
	)
}

const icon = () => buttonStyle().icon()

const Handle = (props: { label: string; reveal?: 'hover' }) => (
	<button
		type="button"
		aria-label={`Reorder ${props.label}`}
		{...dragHandle({ reveal: props.reveal })}
	>
		<IconGripVertical {...icon()} aria-hidden="true" />
	</button>
)

/** Every drag-and-drop visual at rest, side by side: the review sheet for themes. */
export function DragAndDropVisuals() {
	const edges: DropEdge[] = ['top', 'bottom']
	return (
		<div {...stylex.attrs(s.sheet)}>
			<Cell title="dropIndicator: edges top / bottom, gap 8">
				<div {...stylex.attrs(s.stack)}>
					<For each={edges}>
						{(edge) => (
							<div {...stylex.attrs(s.item)}>
								Item, {edge}
								<div {...dropIndicator({ edge, gap: 8 })} />
							</div>
						)}
					</For>
				</div>
			</Cell>
			<Cell title="dropIndicator: edges left / right, gap 16">
				<div {...stylex.attrs(s.row)}>
					<div {...stylex.attrs(s.tile)}>
						<div {...dropIndicator({ edge: 'left', gap: 16 })} />
					</div>
					<div {...stylex.attrs(s.tile)}>
						<div {...dropIndicator({ edge: 'right', gap: 16 })} />
					</div>
				</div>
			</Cell>
			<Cell title="terminal: bleed / inset / none">
				<div {...stylex.attrs(s.stack)}>
					<For each={['bleed', 'inset', 'none'] as const}>
						{(terminal) => (
							<div {...stylex.attrs(s.item)}>
								{terminal}
								<div {...dropIndicator({ edge: 'bottom', gap: 8, terminal })} />
							</div>
						)}
					</For>
					<div {...stylex.attrs(s.item)}>spacer</div>
				</div>
			</Cell>
			<Cell title="tree: indent levels, outline (make child), blocked">
				<div {...stylex.attrs(s.stack)}>
					<div {...stylex.attrs(s.item)}>
						Level 0
						<div {...dropIndicator({ edge: 'bottom', gap: 8, indent: 0 })} />
					</div>
					<div {...stylex.attrs(s.item)}>
						Level 1 (reparent line at 24px)
						<div {...dropIndicator({ edge: 'bottom', gap: 8, indent: 24 })} />
					</div>
					<div {...stylex.attrs(s.item)}>
						Make child
						<div {...dropOutline()} />
					</div>
					<div {...stylex.attrs(s.item)}>
						Blocked
						<div {...dropOutline({ tone: 'blocked' })} />
					</div>
				</div>
			</Cell>
			<Cell title="dropTarget: idle / over">
				<div {...stylex.attrs(s.row)}>
					<div {...dropTarget({ state: 'idle' }, s.column)}>
						<div {...stylex.attrs(s.card)}>Idle</div>
					</div>
					<div {...dropTarget({ state: 'over' }, s.column)}>
						<div {...stylex.attrs(s.card)}>Over</div>
					</div>
				</div>
			</Cell>
			<Cell title="dropTarget: group (innermost tree level)">
				<div {...dropTarget({ state: 'group' }, s.stack)}>
					<div {...stylex.attrs(s.item)}>Child A</div>
					<div {...stylex.attrs(s.item)}>Child B</div>
				</div>
			</Cell>
			<Cell title="dragSource: at rest / dragging">
				<div {...stylex.attrs(s.stack)}>
					<div {...dragSource({ grab: true }, s.item)}>
						<Handle label="Item at rest" />
						At rest (grab cursor)
					</div>
					<div {...dragSource({ dragging: true }, s.item)}>
						<Handle label="Item being dragged" />
						Dragging (40%)
					</div>
				</div>
			</Cell>
			<Cell title="dragHandle: always / hover-revealed / menu open">
				<div {...stylex.attrs(s.stack)}>
					<div {...dragSource({}, s.item)}>
						<Handle label="Always" />
						Always visible
					</div>
					<div {...dragSource({ grab: 'delayed' }, s.item)}>
						<Handle label="Hover" reveal="hover" />
						Hover or focus to reveal
					</div>
					<div {...dragSource({}, s.item)}>
						<button
							type="button"
							aria-label="Reorder (menu open)"
							{...dragHandle({ active: true })}
						>
							<IconGripVertical {...icon()} aria-hidden="true" />
						</button>
						Menu open (active)
					</div>
				</div>
			</Cell>
			<Cell title="dragPreview: item / card">
				<div {...stylex.attrs(s.stack)}>
					<div {...dragPreview()}>Organize a team-building event</div>
					<div {...dragPreview({ kind: 'card' }, s.previewCard)}>
						Design review
						<div {...stylex.attrs(s.caption)}>ENG-142 · In progress</div>
					</div>
				</div>
			</Cell>
		</div>
	)
}
