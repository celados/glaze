import { IconChevronRight, IconMoreHorizontal } from '@celados/glaze/icons'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import { For } from 'solid-js'

const hidden = ['Documentation', 'Building blocks', 'Navigation']

// The middle of a long trail behind one step; its menu lists the hidden steps.
export default function BreadcrumbCollapsed() {
	const b = breadcrumb()
	return (
		<nav aria-label="Breadcrumb" {...b.root()}>
			<ol {...b.list()}>
				<li {...b.item()}>
					<a href="/" {...b.link()}>
						<span {...b.label()}>Home</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</a>
				</li>
				<li {...b.item()}>
					<Menu>
						<MenuTrigger aria-label="Show 3 hidden steps" {...b.link()}>
							<IconMoreHorizontal aria-hidden="true" {...b.ellipsis()} />
							<IconChevronRight aria-hidden="true" {...b.separator()} />
						</MenuTrigger>
						<MenuContent>
							<For each={hidden}>
								{(step) => <MenuItem value={step} label={step} />}
							</For>
						</MenuContent>
					</Menu>
				</li>
				<li {...b.item()}>
					<a href="/docs" {...b.link()}>
						<span {...b.label()}>Components</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</a>
				</li>
				<li {...b.item()}>
					<span aria-current="page" {...b.page()}>
						<span {...b.label()}>Breadcrumb</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</span>
				</li>
			</ol>
		</nav>
	)
}
