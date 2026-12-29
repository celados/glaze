import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerTitle,
	DrawerTrigger,
} from '../../../../src/components/drawer'

export const claim = '[data-slot]'

// Closed only: an open modal drawer would make the shared page inert.
export function Fixture() {
	return (
		<Drawer>
			<DrawerTrigger>Open drawer fixture</DrawerTrigger>
			<DrawerContent>
				<DrawerTitle>Drawer fixture</DrawerTitle>
				<DrawerClose>Done</DrawerClose>
			</DrawerContent>
		</Drawer>
	)
}
