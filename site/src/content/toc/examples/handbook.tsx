import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { text } from '@celados/glaze/stylex/text'
import { createHeadings, Toc } from '@celados/glaze/toc'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	frame: { position: 'relative', width: '100%', height: 420 },
	pane: { width: '100%', height: '100%' },
	article: {
		boxSizing: 'border-box',
		maxWidth: 448 + 2 * 96,
		marginInline: 'auto',
		paddingBlock: 40,
		paddingInline: { default: 64, '@media (min-width: 640px)': 96 },
	},
	// Space only above a block: 24px above a section, 20px above a
	// subsection, 8px under a heading. Prose wraps where a line fills.
	h2: {
		marginTop: { default: 24, ':first-child': 0 },
		marginBottom: 0,
		textWrap: 'wrap',
	},
	h3: { marginTop: 20, marginBottom: 0, textWrap: 'wrap' },
	paragraph: { marginTop: 8, marginBottom: 0, textWrap: 'wrap' },
	rail: {
		position: 'absolute',
		right: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
})

export default function Handbook() {
	const [article, setArticle] = createSignal<HTMLElement>()
	// Every h2 and h3 with an id, kept in step with the article.
	const items = createHeadings(article)
	const h2 = text({ role: 'title' }, s.h2)
	const h3 = text({ role: 'subtitle', weight: 'semibold' }, s.h3)
	const p = text({ role: 'body', tone: 'muted' }, s.paragraph)
	return (
		<div {...stylex.props(s.frame)}>
			<ScrollArea styles={s.pane}>
				<ScrollAreaViewport>
					<ScrollAreaContent>
						<article ref={setArticle} {...stylex.props(s.article)}>
							<h2 id="handbook-install" {...h2}>
								Install
							</h2>
							<p {...p}>
								1 package adds the rail with its springs, its hover highlight
								and the menus’ surface.
							</p>
							<h3 id="handbook-requirements" {...h3}>
								Requirements
							</h3>
							<p {...p}>
								Solid 2, StyleX and UI SDK, like every Glaze component.
							</p>
							<h2 id="handbook-headings" {...h2}>
								Your headings
							</h2>
							<p {...p}>
								Each heading needs an id for its link to point at. Most Markdown
								renderers add one.
							</p>
							<h3 id="handbook-levels" {...h3}>
								Levels
							</h3>
							<p {...p}>
								Your h2 headings get the longest bars, and your h3 headings
								shorter ones, indented in the list.
							</p>
							<h3 id="handbook-long-titles" {...h3}>
								Long titles that do not fit in the list are cut short
							</h3>
							<p {...p}>
								A heading longer than the list is cut short, and shows whole in
								a tooltip when you point at it.
							</p>
							<h2 id="handbook-placement" {...h2}>
								Placement
							</h2>
							<p {...p}>
								Pin the rail in the page margin, 24px from the side and centered
								on the height of the view.
							</p>
							<h3 id="handbook-sticky-header" {...h3}>
								Sticky headers
							</h3>
							<p {...p}>
								Give your headings a scroll-margin-top as tall as the header,
								plus some air. A click lands each heading there, and so do hash
								links.
							</p>
							<h3 id="handbook-panes" {...h3}>
								Scrolling panes
							</h3>
							<p {...p}>
								In a pane that scrolls on its own, like this one, the rail finds
								the pane and scrolls it, and leaves the page and its address
								alone.
							</p>
							<h2 id="handbook-access" {...h2}>
								Keyboard and screen readers
							</h2>
							<p {...p}>
								Every bar is a link, so the Tab key and a screen reader reach
								each section while the rail is closed.
							</p>
							<h3 id="handbook-motion" {...h3}>
								Reduced motion
							</h3>
							<p {...p}>
								With reduced motion the list fades in place, and a click jumps
								straight to its section.
							</p>
							<h2 id="handbook-try" {...h2}>
								Try it
							</h2>
							<p {...p}>
								Scroll this pane and watch the dark bar follow, then rest on the
								rail and click a section.
							</p>
						</article>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Toc side="right" items={items()} styles={s.rail} />
		</div>
	)
}
