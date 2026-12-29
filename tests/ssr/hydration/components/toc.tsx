import { For } from 'solid-js'

import { Toc } from '../../../../src/components/toc'

const items = [
	{ id: 'hyd-toc-intro', label: 'Intro', depth: 2 },
	{ id: 'hyd-toc-api', label: 'API', depth: 3 },
	{ id: 'hyd-toc-notes', label: 'Notes', depth: 2 },
]

export const claim = '[data-testid="tocs"] a[data-slot="toc-link"]'

export function Fixture() {
	return (
		<section data-testid="tocs" style={{ position: 'relative' }}>
			<Toc items={items} />
			<Toc
				items={items}
				side="right"
				aria-label="Custom host toc"
				render={(props) => <aside data-testid="hyd-toc-aside" {...props} />}
			/>
			<div
				data-testid="hyd-toc-scroll"
				style={{ height: '160px', overflow: 'auto', 'scrollbar-width': 'none' }}
			>
				<For each={items}>
					{(item) => (
						<section style={{ height: '220px' }}>
							<h2 id={item.id}>{item.label}</h2>
							<p>Section body for {item.label}.</p>
						</section>
					)}
				</For>
			</div>
		</section>
	)
}
