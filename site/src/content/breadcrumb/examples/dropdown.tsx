import { IconChevronRight } from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import { createSignal, For } from 'solid-js'

const sections = ['Components', 'Systems', 'Blocks']

// A step that opens its siblings: a Menu trigger wearing `link()`.
export default function BreadcrumbDropdown() {
	const b = breadcrumb()
	const [section, setSection] = createSignal('Components')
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
						<MenuTrigger {...b.link()}>
							<span {...b.label()}>{section()}</span>
							<IconChevronRight aria-hidden="true" {...b.separator()} />
						</MenuTrigger>
						<MenuContent>
							<MenuRadioGroup
								value={section()}
								onValueChange={(next) => setSection(next)}
							>
								<For each={sections}>
									{(label) => <MenuRadioItem value={label} label={label} />}
								</For>
							</MenuRadioGroup>
						</MenuContent>
					</Menu>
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
