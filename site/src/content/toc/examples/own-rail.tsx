import { createToc } from '@celados/glaze/primitives/toc'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { text } from '@celados/glaze/stylex/text'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const sections = [
	{ id: 'own-overview', label: 'Overview' },
	{ id: 'own-install', label: 'Install' },
	{ id: 'own-usage', label: 'Usage' },
	{ id: 'own-theming', label: 'Theming' },
	{ id: 'own-faq', label: 'FAQ' },
]

const s = stylex.create({
	frame: { position: 'relative', width: '100%', height: 320 },
	pane: { width: '100%', height: '100%' },
	article: {
		boxSizing: 'border-box',
		maxWidth: 448 + 2 * 96,
		marginInline: 'auto',
		paddingBlock: 40,
		paddingInline: { default: 64, '@media (min-width: 640px)': 96 },
	},
	section: { minHeight: 200 },
	heading: { marginTop: 0, marginBottom: 8 },
	ticks: {
		position: 'absolute',
		left: 24,
		top: '50%',
		transform: 'translateY(-50%)',
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	link: { display: 'block', paddingBlock: 4 },
	tick: {
		display: 'block',
		width: 14,
		height: 2,
		borderRadius: 1,
		backgroundColor: colors.border,
		transitionProperty: 'width, background-color',
		transitionDuration: '160ms',
	},
	tickOn: { width: 24, backgroundColor: colors.foreground },
})

export default function OwnRail() {
	// The same spy and click as <Toc>, under ticks of your own.
	const toc = createToc({ ids: () => sections.map((section) => section.id) })
	return (
		<div {...stylex.props(s.frame)}>
			<ScrollArea styles={s.pane}>
				<ScrollAreaViewport>
					<ScrollAreaContent>
						<article {...stylex.props(s.article)}>
							<For each={sections}>
								{(section) => (
									<section {...stylex.props(s.section)}>
										<h2 id={section.id} {...text({ role: 'title' }, s.heading)}>
											{section.label}
										</h2>
										<p {...text({ tone: 'muted' })}>
											The tick of the section you read grows and darkens.
										</p>
									</section>
								)}
							</For>
						</article>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<nav aria-label="Sections">
				<ul {...stylex.props(s.ticks)}>
					<For each={sections}>
						{(section) => (
							<li>
								<a
									href={`#${section.id}`}
									aria-label={section.label}
									aria-current={
										toc.isActive(section.id) ? 'location' : undefined
									}
									onClick={(event) => toc.navigate(event, section.id)}
									{...stylex.props(s.link)}
								>
									<span
										{...stylex.props(
											s.tick,
											toc.isActive(section.id) && s.tickOn,
										)}
									/>
								</a>
							</li>
						)}
					</For>
				</ul>
			</nav>
		</div>
	)
}
