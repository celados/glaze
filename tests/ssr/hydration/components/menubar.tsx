import {
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '../../../../src/components/menu'
import { Menubar } from '../../../../src/components/menubar'

export const claim = '[data-slot]'

export function Fixture() {
	return (
		<Menubar aria-label="Menubar fixture">
			<Menu>
				<MenuTrigger>File fixture</MenuTrigger>
				<MenuContent>
					<MenuItem value="new" label="New fixture" />
				</MenuContent>
			</Menu>
			<Menu>
				<MenuTrigger>Edit fixture</MenuTrigger>
				<MenuContent>
					<MenuItem value="undo" label="Undo fixture" />
				</MenuContent>
			</Menu>
		</Menubar>
	)
}
