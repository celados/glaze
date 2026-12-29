import {
	IconChevronRight,
	IconFileText,
	IconFolder,
	IconGlobe,
	IconHome,
	IconPalette,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import { For } from 'solid-js'

const steps = [
	{ label: 'Projects', href: '/projects', icon: IconFolder },
	{ label: 'Website', href: '/projects/website', icon: IconGlobe },
	{ label: 'Design', href: '/projects/website/design', icon: IconPalette },
]

export default function BreadcrumbIcons() {
	const b = breadcrumb()
	const hover = motion((list: HTMLOListElement) =>
		attachFluidHover(list, {
			rows: 'li > :is(a, button)',
			axis: 'x',
			highlight: b.highlight(),
		}),
	)
	return (
		<nav aria-label="Breadcrumb" {...b.root()}>
			<ol {...b.list()} ref={hover}>
				<li {...b.item()}>
					{/* An icon alone: the link takes its name from aria-label. */}
					<a href="/" aria-label="Home" {...b.link()}>
						<IconHome aria-hidden="true" {...b.icon()} />
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</a>
				</li>
				<For each={steps}>
					{(step) => (
						<li {...b.item()}>
							<a href={step.href} {...b.link()}>
								<step.icon aria-hidden="true" {...b.icon()} />
								<span {...b.label()}>{step.label}</span>
								<IconChevronRight aria-hidden="true" {...b.separator()} />
							</a>
						</li>
					)}
				</For>
				<li {...b.item()}>
					<span aria-current="page" {...b.page()}>
						<IconFileText aria-hidden="true" {...b.icon()} />
						<span {...b.label()}>Roadmap.md</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</span>
				</li>
			</ol>
		</nav>
	)
}
