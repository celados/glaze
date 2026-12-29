import { IconChevronRight } from '@celados/glaze/icons'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
})

const trail = [
	{ label: 'Home', href: '/' },
	{ label: 'Docs', href: '/docs' },
]

function Trail(props: { label: string; size?: 'compact' }) {
	const b = () => breadcrumb({ size: props.size })
	return (
		<nav aria-label={props.label} {...b().root()}>
			<ol {...b().list()}>
				<For each={trail}>
					{(crumb) => (
						<li {...b().item()}>
							<a href={crumb.href} {...b().link()}>
								<span {...b().label()}>{crumb.label}</span>
								<IconChevronRight aria-hidden="true" {...b().separator()} />
							</a>
						</li>
					)}
				</For>
				<li {...b().item()}>
					<span aria-current="page" {...b().page()}>
						<span {...b().label()}>Breadcrumb</span>
					</span>
				</li>
			</ol>
		</nav>
	)
}

export default function BreadcrumbCompact() {
	return (
		<div {...stylex.props(s.column)}>
			<Trail label="Default trail" />
			<Trail label="Compact trail" size="compact" />
		</div>
	)
}
