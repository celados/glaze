import { omit } from 'solid-js'

import type { StyleArg } from '../stylex/compose'

import {
	attachMarkdownActions,
	Markdown as MarkdownPrimitive,
	type MarkdownProps as MarkdownPrimitiveProps,
	type MarkdownScrollFrameProps,
} from '../primitives/markdown'
import { mergeStyle } from '../stylex/compose'
import {
	markdown,
	markdownCodeViewport,
	type MarkdownStyleOptions,
} from '../stylex/markdown'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaCorner,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

export { attachMarkdownActions }

export type MarkdownProps = MarkdownPrimitiveProps &
	MarkdownStyleOptions & {
		/** Compose overrides before serialization. */
		styles?: StyleArg
	}

/**
 * Markdown, streamed or finished, in Glaze's type: pass the accumulated `text`
 * and `streaming` while it arrives. The primitive
 * (`@celados/glaze/primitives/markdown`) renders and patches words' HTML; this
 * sets Glaze's tokens for `@celados/glaze/markdown.css`, which the app imports
 * once, as `reset.css`. Code blocks, tables and diagrams scroll in Glaze's
 * ScrollArea (`MarkdownScrollFrame`); pass `scrollFrame` to render another.
 */
export function Markdown(props: MarkdownProps) {
	const rest = omit(props, 'size', 'styles', 'class', 'style', 'scrollFrame')
	const root = () => markdown({ size: props.size }, props.styles)
	return (
		<MarkdownPrimitive
			{...rest}
			scrollFrame={props.scrollFrame ?? MarkdownScrollFrame}
			class={[root().class, props.class].filter(Boolean).join(' ')}
			style={mergeStyle(root().style, props.style)}
		/>
	)
}

/**
 * The ScrollArea a wide block of Markdown scrolls in: across for a table or a
 * diagram, both ways for code (capped at 28rem tall), FF's overlay thumbs.
 */
export function MarkdownScrollFrame(props: MarkdownScrollFrameProps) {
	const code = props.block === 'code'
	return (
		<ScrollArea>
			<ScrollAreaViewport styles={code && markdownCodeViewport()}>
				<ScrollAreaContent ref={props.content} />
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
			{code && <ScrollAreaScrollbar />}
			{code && <ScrollAreaCorner />}
		</ScrollArea>
	)
}
