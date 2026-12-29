import { IconChevronRight, IconMoreHorizontal } from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import { createSignal, For } from 'solid-js'

const hidden = ['Documentation', 'Building blocks', 'Navigation']
const sections = ['Components', 'Systems', 'Blocks']

// Both menus open on a press: the ellipsis (its tooltip names what it hides)
// and the Components step.
export default function BreadcrumbClick() {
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
						<Tooltip>
							<TooltipTrigger
								render={(tip) => (
									<MenuTrigger
										{...tip}
										aria-label="Show 3 hidden steps"
										{...b.link()}
									>
										<IconMoreHorizontal aria-hidden="true" {...b.ellipsis()} />
										<IconChevronRight aria-hidden="true" {...b.separator()} />
									</MenuTrigger>
								)}
							/>
							<TooltipContent side="bottom">3 hidden steps</TooltipContent>
						</Tooltip>
						<MenuContent>
							<For each={hidden}>
								{(step) => <MenuItem value={step} label={step} />}
							</For>
						</MenuContent>
					</Menu>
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
