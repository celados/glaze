import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { text } from '@celados/glaze/stylex/text'
import { Toc } from '@celados/glaze/toc'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const sections = [
	{
		id: 'guide-springs',
		label: 'Springs, not durations',
		body: [
			'Every motion in Fluid Functionalism runs on a spring, at 1 of 3 speeds from fast to slow.',
			'The bigger the thing that moves, the slower its spring. You pick a tier, never a number of milliseconds.',
		],
	},
	{
		id: 'guide-exits',
		label: 'Quick exits',
		body: [
			'What leaves goes faster than it came, on a short tween with no bounce.',
			'A dismissal reads as done, not as the entrance played backwards.',
		],
	},
	{
		id: 'guide-hover',
		label: '1 highlight per list',
		body: [
			'Hover a list and 1 highlight glides from item to item under the pointer.',
			'It never blinks off between rows, so the eye follows 1 thing instead of many.',
		],
	},
	{
		id: 'guide-weight',
		label: 'Weight without reflow',
		body: [
			'A selected label gets heavier, and the words around it stay where they were.',
			'A hidden copy at the heavier weight holds the width before the change.',
		],
	},
	{
		id: 'guide-surfaces',
		label: 'Surfaces that stack',
		body: [
			'Menus, cards and dialogs sit on a ladder of surfaces, each with its hairline and shadow.',
			'What floats above the page reads as above it, in light and in dark.',
		],
	},
	{
		id: 'guide-layers',
		label: '4 layers, 1 component',
		body: [
			'Every component is built from tokens, style functions, motion and a behavior primitive.',
			'Take the whole component, or only the layers you need.',
		],
	},
	{
		id: 'guide-install',
		label: '1 package',
		body: [
			'Glaze installs as 1 package and brings its springs, its hover highlight and its surfaces along.',
		],
	},
	{
		id: 'guide-skill',
		label: 'A skill for your agent',
		body: [
			'The Glaze skill teaches your coding agent the same rules.',
			'What it builds next to these components moves like them.',
		],
	},
]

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
	// Space only above a block: 24px above a section, 8px under its heading,
	// 12px between paragraphs. Prose wraps where a line fills.
	heading: {
		marginTop: { default: 24, ':first-child': 0 },
		marginBottom: 0,
		textWrap: 'wrap',
	},
	paragraph: { marginTop: 12, marginBottom: 0, textWrap: 'wrap' },
	lead: { marginTop: 8 },
	rail: {
		position: 'absolute',
		left: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
})

export default function Guide() {
	return (
		<div {...stylex.attrs(s.frame)}>
			<ScrollArea styles={s.pane}>
				<ScrollAreaViewport>
					<ScrollAreaContent>
						<article {...stylex.attrs(s.article)}>
							<For each={sections}>
								{(section) => (
									<>
										<h2 id={section.id} {...text({ role: 'title' }, s.heading)}>
											{section.label}
										</h2>
										<For each={section.body}>
											{(paragraph, i) => (
												<p
													{...text(
														{ role: 'body', tone: 'muted' },
														s.paragraph,
														i() === 0 && s.lead,
													)}
												>
													{paragraph}
												</p>
											)}
										</For>
									</>
								)}
							</For>
						</article>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Toc items={sections} styles={s.rail} />
		</div>
	)
}
