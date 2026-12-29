import { toSolid } from '@celados/glaze/stylex/compose'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'
import { For } from 'solid-js'

import {
	ScrollArea as GlazeScrollArea,
	ScrollAreaContent as GlazeScrollAreaContent,
	ScrollAreaScrollbar as GlazeScrollAreaScrollbar,
	ScrollAreaViewport as GlazeScrollAreaViewport,
} from '../../src/components/scroll-area'
import { colors, font, shape, size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a scroll area built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/scroll-area`, the thumb included) and the look
// (`stylex/scroll-area`), imported through the package subpaths. The
// scrollbar's fade and the thumb's widening are CSS on UI SDK's attributes, so
// no motion module is needed. The pre-bound `ScrollArea` sits beside it;
// tests/storybook/scroll-area.spec.ts checks that both behave alike (the
// named region, scrolling, the scrollbar showing on hover, the thumb).

const s = stylex.create({
	row: { display: 'flex', gap: 16, flexWrap: 'wrap' },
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
	rows: { margin: 0, padding: 4, listStyle: 'none' },
	item: { paddingBlock: 6, paddingInline: 12 },
})

const rows = Array.from({ length: 40 }, (_, index) => `Row ${index + 1}`)

function Rows() {
	return (
		<ul {...toSolid(stylex.props(s.rows))}>
			<For each={rows}>
				{(row) => <li {...toSolid(stylex.props(s.item))}>{row}</li>}
			</For>
		</ul>
	)
}

function ComposedScrollArea(props: { name: string }) {
	const sa = scrollAreaStyle()
	return (
		<ScrollArea {...sa.root(s.box)}>
			<ScrollAreaViewport
				{...sa.viewport()}
				role="region"
				aria-label={props.name}
			>
				<ScrollAreaContent {...sa.content()}>
					<Rows />
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar {...sa.scrollbar()}>
				<ScrollAreaThumb {...sa.thumb()} />
			</ScrollAreaScrollbar>
		</ScrollArea>
	)
}

function PreBoundScrollArea(props: { name: string }) {
	return (
		<GlazeScrollArea styles={s.box}>
			<GlazeScrollAreaViewport role="region" aria-label={props.name}>
				<GlazeScrollAreaContent>
					<Rows />
				</GlazeScrollAreaContent>
			</GlazeScrollAreaViewport>
			<GlazeScrollAreaScrollbar />
		</GlazeScrollArea>
	)
}

export function ScrollAreaComposed() {
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<ComposedScrollArea name="Composed" />
			<PreBoundScrollArea name="Pre-bound" />
		</div>
	)
}
