import * as stylex from '@stylexjs/stylex'
import { For, onCleanup, onSettled } from 'solid-js'
import { attribution } from 'solid-js/attribution'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import { Toc } from '../../src/components/toc'

const items = Array.from({ length: 8 }, (_, index) => ({
	id: `section-${index + 1}`,
	depth: index % 3 === 2 ? 3 : 2,
	label: `Section ${index + 1}`,
}))

const s = stylex.create({
	frame: { position: 'relative', width: 480, height: 300 },
	pane: { width: '100%', height: '100%' },
	rail: {
		position: 'absolute',
		left: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
	section: { height: 260, paddingInline: 64 },
})

/**
 * A reading pane under Solid's cost checks, with every link marked
 * `data-active` the way `@solidjs/router` marks same-page `#hash` links
 * (`tests/storybook/toc-diagnostics.spec.ts`).
 */
export function TocProbe() {
	onCleanup(attribution.enable())
	let nav: HTMLElement | undefined
	onSettled(() => {
		for (const link of nav?.querySelectorAll('a') ?? [])
			link.setAttribute('data-active', '')
	})
	return (
		<div {...stylex.props(s.frame)}>
			<ScrollArea styles={s.pane}>
				<ScrollAreaViewport data-testid="toc-probe-article">
					<ScrollAreaContent>
						<For each={items}>
							{(item) => (
								<section {...stylex.props(s.section)}>
									<h2 id={item.id}>{item.label}</h2>
									<p>Body of {item.label}.</p>
								</section>
							)}
						</For>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Toc
				ref={(element: HTMLElement) => (nav = element)}
				items={items}
				styles={s.rail}
			/>
		</div>
	)
}
