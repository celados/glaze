import {
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '../../../../src/components/menu'
import { button } from '../../../../src/stylex/button'

export const claim = '[data-slot]'

// The second trigger is in function-form `render`: through
// Glaze's wrapper its props reach UI SDK merged, the shape that once failed to
// hydrate. Popover, Dialog and Tooltip fixtures carry one too.
export function Fixture() {
	return (
		<>
			<Menu>
				<MenuTrigger>Menu fixture</MenuTrigger>
				<MenuContent>
					<MenuItem value="rename" label="Rename fixture" />
					<MenuItem value="delete" label="Delete fixture" destructive />
				</MenuContent>
			</Menu>
			<Menu>
				<MenuTrigger
					render={(trigger) => (
						<button
							{...trigger}
							type="button"
							{...button({ variant: 'secondary' })}
						>
							Rendered trigger
						</button>
					)}
				/>
				<MenuContent>
					<MenuItem value="copy" label="Copy fixture" />
				</MenuContent>
			</Menu>
		</>
	)
}
