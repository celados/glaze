import { createHtmlRenderer, type HtmlOptions } from '@pierre/words/html'

// `@celados/glaze/primitives/markdown-html`: Markdown rendered once to an HTML
// string, for content the server renders and caches (an article, docs, a
// changelog). No Solid, no streaming, no islands: the page sets the string as
// the inner HTML of its own root, which carries the look, and wires code
// block copy/download in the browser with `attachMarkdownActions` from
// `@celados/glaze/primitives/markdown` (or `@celados/glaze/markdown`):
//
//   <div {...markdown({ size: 'article' })} ref={root} data-markdown="root" innerHTML={html} />
//   onSettled(() => { return attachMarkdownActions(root) })
//
// Interactive or streamed Markdown is `Markdown` from `primitives/markdown`,
// rendered in the browser. This module imports words (and compiles its Wasm)
// when it loads: import it from server code.

/** words' rendering options, as its own `Markdown` takes them. */
export type MarkdownOptions = Omit<HtmlOptions, 'islands'>

/**
 * Finished Markdown as HTML for a `[data-markdown="root"]` element: raw HTML
 * is dropped and unsafe URL schemes are rejected, so the string is safe to set
 * as `innerHTML`.
 */
export function renderMarkdown(
	text: string,
	options: MarkdownOptions = {},
): string {
	const formatter = createHtmlRenderer(options)
	try {
		return formatter.render(text, false, false).html
	} finally {
		formatter.dispose()
	}
}
