import { IconChevronRight } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'

// A long step stops at 12rem and cuts with an ellipsis.
export default function BreadcrumbLong() {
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
					<a href="/" {...b.link()}>
						<span {...b.label()}>Home</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</a>
				</li>
				<li {...b.item()}>
					<a href="/reports/quarterly" {...b.link()}>
						<span {...b.label()}>
							Quarterly revenue by region and product line, 2026
						</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</a>
				</li>
				<li {...b.item()}>
					<span aria-current="page" {...b.page()}>
						<span {...b.label()}>Summary</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</span>
				</li>
			</ol>
		</nav>
	)
}
