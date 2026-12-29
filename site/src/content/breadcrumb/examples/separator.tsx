import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'

// Any glyph or text can stand in for the chevron.
export default function BreadcrumbSeparator() {
	const b = breadcrumb()
	// One highlight glides along the trail.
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
					<a href="/" {...b.link()}>
						<span {...b.label()}>Home</span>
						<span aria-hidden="true" {...b.separator()}>
							/
						</span>
					</a>
				</li>
				<li {...b.item()}>
					<a href="/docs" {...b.link()}>
						<span {...b.label()}>Docs</span>
						<span aria-hidden="true" {...b.separator()}>
							/
						</span>
					</a>
				</li>
				<li {...b.item()}>
					<span aria-current="page" {...b.page()}>
						<span {...b.label()}>Breadcrumb</span>
						<span aria-hidden="true" {...b.separator()}>
							/
						</span>
					</span>
				</li>
			</ol>
		</nav>
	)
}
