import { Markdown } from '@celados/glaze/markdown'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// FF's doc text (text-site-body text-muted-foreground: 13/20, muted, 16px
// between blocks) through the Markdown root's `--md-*` values. What those
// cannot reach (the inline code chip, links, tables) is styles/prose.css,
// under the `doc-prose` class.
const s = stylex.create({
	prose: {
		'--md-ink': colors.mutedForeground,
		'--md-link': colors.foreground,
		'--md-font-size': size.body,
		'--md-line-height': size.bodyLine,
		'--md-block-gap': '16px',
		'--md-item-gap': '4px',
		// FF's chip is on text-site-caption, down a step at compact size.
		'--prose-code-size': size.caption,
		'--prose-code-line': size.captionLine,
		'--prose-ink': colors.foreground,
		'--prose-rule': `color-mix(in oklab, ${colors.border} 40%, transparent)`,
		'--prose-rule-strong': colors.border,
	},
	tight: { '--md-block-gap': '8px' },
})

// The router answers only `link` anchors (site/src/router.ts). A cross-link to
// a page route (`/`, `/docs…`, `/sink`) opts in; `/llms.txt` and other files
// stay document loads, and `#hash` links stay the browser's.
const pageHref = /\shref="\/(?:docs(?:[/?#][^"]*)?|sink(?:[?#][^"]*)?)?"/
const components = {
	a: (html: string) =>
		pageHref.test(html) ? html.replace(/^<a /, '<a link ') : html,
}

/** A doc page's Markdown: section text, design details, API descriptions. */
export function Prose(props: { text: string; tight?: boolean }) {
	return (
		<Markdown
			text={props.text}
			class="doc-prose"
			components={components}
			styles={[s.prose, props.tight && s.tight]}
		/>
	)
}
