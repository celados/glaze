import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { ScrollAreaType } from '../../src/components/scroll-area'

import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import {
	createScrollAreaController,
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaCorner,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import { colors, font, shape, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// ScrollArea on UI SDK (docs/ui-sdk-migration/components/scroll-area.md): each
// of UI SDK's documented ScrollArea states with Glaze's look.

const s = stylex.create({
	box: {
		height: 200,
		width: 240,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		fontFamily: font.sans,
		fontSize: size.text,
		color: colors.foreground,
	},
	wide: { width: 320 },
	rows: { margin: 0, padding: 4, listStyle: 'none' },
	row: { paddingBlock: 6, paddingInline: 12 },
	wideRows: { width: 560 },
	columns: { display: 'flex', gap: 4, padding: 4, width: 'max-content' },
	column: { width: 96, paddingBlock: 8, paddingInline: 12 },
	stack: { display: 'flex', flexDirection: 'column', gap: 8 },
	grid: { display: 'flex', gap: 16, flexWrap: 'wrap' },
	label: { fontFamily: font.mono, fontSize: size.caption },
	popover: { maxHeight: 240 },
	paragraph: { margin: 0 },
})

const rows = Array.from({ length: 40 }, (_, index) => `Row ${index + 1}`)
const columns = Array.from({ length: 12 }, (_, index) => `Column ${index + 1}`)

function Rows(props: { count?: number; wide?: boolean }) {
	return (
		<ul {...stylex.props(s.rows, props.wide && s.wideRows)}>
			<For each={rows.slice(0, props.count ?? rows.length)}>
				{(row) => <li {...stylex.props(s.row)}>{row}</li>}
			</For>
		</ul>
	)
}

/** A vertical list: the scrollbar shows on hover and while scrolling. */
export function ScrollAreaVertical(props: {
	type?: ScrollAreaType
	count?: number
}) {
	return (
		<ScrollArea type={props.type} styles={s.box}>
			<ScrollAreaViewport role="region" aria-label="Rows">
				<ScrollAreaContent>
					<Rows count={props.count} />
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}

/** A row of columns with a horizontal scrollbar. */
export function ScrollAreaHorizontal() {
	return (
		<ScrollArea type="auto" styles={[s.box, s.wide]}>
			<ScrollAreaViewport role="region" aria-label="Columns">
				<ScrollAreaContent>
					<div {...stylex.props(s.columns)}>
						<For each={columns}>
							{(column) => <div {...stylex.props(s.column)}>{column}</div>}
						</For>
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}

/** Both axes overflow: two scrollbars and the corner between them. */
export function ScrollAreaBoth(props: { type?: ScrollAreaType }) {
	return (
		<ScrollArea type={props.type ?? 'auto'} styles={s.box}>
			<ScrollAreaViewport role="region" aria-label="Rows">
				<ScrollAreaContent>
					<Rows wide />
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
			<ScrollAreaScrollbar orientation="horizontal" />
			<ScrollAreaCorner />
		</ScrollArea>
	)
}

/** Each `type` side by side. */
export function ScrollAreaTypes() {
	const types: ScrollAreaType[] = ['hover', 'scroll', 'auto', 'always']
	return (
		<div {...stylex.props(s.grid)}>
			<For each={types}>
				{(type) => (
					<div {...stylex.props(s.stack)}>
						<code {...stylex.props(s.label)}>type="{type}"</code>
						<ScrollArea type={type} styles={s.box}>
							<ScrollAreaViewport role="region" aria-label={`Rows, ${type}`}>
								<ScrollAreaContent>
									<Rows count={20} />
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
					</div>
				)}
			</For>
		</div>
	)
}

/** Right to left: the vertical scrollbar sits on the left. */
export function ScrollAreaRtl() {
	return (
		<div dir="rtl">
			<ScrollAreaBoth />
		</div>
	)
}

/** A controller scrolls the area from outside it and reads where it is. */
export function ScrollAreaController() {
	const controller = createScrollAreaController()
	const [edge, setEdge] = createSignal('start')
	const read = () =>
		setEdge(
			controller.isAtEnd()
				? 'end'
				: controller.isAtStart()
					? 'start'
					: 'middle',
		)
	return (
		<div {...stylex.props(s.stack)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => controller.scrollToEnd({ behavior: 'instant' })}
			>
				Jump to the end
			</button>
			<ScrollArea controller={controller} styles={s.box}>
				<ScrollAreaViewport role="region" aria-label="Rows" onScroll={read}>
					<ScrollAreaContent>
						<Rows />
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Readout name="scroll-area">{edge()}</Readout>
		</div>
	)
}

/**
 * A popover whose body is text only: its viewport is a tab stop, so keyboard
 * users can scroll it, and it is named as the dialog is.
 */
export function ScrollAreaInPopover() {
	return (
		<Popover>
			<PopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Terms
					</button>
				)}
			/>
			<PopoverContent styles={s.popover}>
				<PopoverTitle>Terms of service</PopoverTitle>
				<For each={rows.slice(0, 20)}>
					{(row) => <p {...stylex.props(s.paragraph)}>Clause {row}.</p>}
				</For>
			</PopoverContent>
		</Popover>
	)
}
